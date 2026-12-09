import { NextResponse, NextRequest } from 'next/server';
import { checkLaravelOnline, getLaravelApiBase, supabase } from '@/lib/serverDb';

function sanitizeAssetUrl(val?: string | null): string {
  if (!val) return '';
  return val.replace(/https?:\/\/(127\.0\.0\.1|localhost):8000/, '');
}

function buildSettingsResponse(map: Record<string, any>) {
  const appName = map.app_name || map.restaurant_name || 'Restaurant';
  const posBrandName = map.pos_brand_name || `${appName} POS`;
  const rawLogo = sanitizeAssetUrl(map.app_logo) || '/storage/branding/logo.svg';
  const rawFavicon =
    sanitizeAssetUrl(map.app_favicon) ||
    sanitizeAssetUrl(map.app_logo) ||
    '/storage/branding/favicon.ico';

  return {
    ...map,
    app_name: appName,
    restaurant_name: map.restaurant_name || appName,
    restaurantName: map.restaurant_name || appName,
    name: appName,
    pos_brand_name: posBrandName,
    browser_name: posBrandName,
    kitchen_brand_name: map.kitchen_brand_name || `${appName} Kitchen`,
    kds_brand_name: map.kds_brand_name || map.kitchen_brand_name || `${appName} Kitchen`,
    login_brand_name: map.login_brand_name || `${appName} Login`,
    manager_brand_name: map.manager_brand_name || `${appName} Manager`,
    app_logo: rawLogo,
    logo_url: rawLogo,
    logo: rawLogo,
    restaurantLogo: rawLogo,
    app_favicon: rawFavicon,
    favicon_url: rawFavicon,
    favicon: rawFavicon,
    tax_rate: map.tax_rate !== undefined ? Number(map.tax_rate) : 5,
    currency: map.currency || 'Rs. ',
  };
}

export async function GET() {
  // 1. Try Laravel if online
  if (await checkLaravelOnline()) {
    try {
      const res = await fetch(`${getLaravelApiBase()}/settings`, {
        headers: { Accept: 'application/json' },
      });
      if (res.ok) {
        const data = await res.json();
        return NextResponse.json(buildSettingsResponse(data));
      }
    } catch {
      // Fallback below
    }
  }

  // 2. Query Supabase settings table directly
  if (supabase) {
    try {
      const { data, error } = await supabase.from('settings').select('*');
      if (!error && data && data.length > 0) {
        const map: Record<string, any> = {};
        data.forEach((r: any) => {
          map[r.key] = r.value;
        });
        return NextResponse.json(buildSettingsResponse(map));
      }
    } catch (err) {
      console.warn('Supabase settings query error, falling back:', err);
    }
  }

  // 3. Fallback defaults matching brand seed
  return NextResponse.json(
    buildSettingsResponse({
      app_name: 'Restaurant',
      pos_brand_name: 'POS',
      kitchen_brand_name: 'Kitchen',
      login_brand_name: 'Login',
      manager_brand_name: 'Manager',
      tax_rate: 5,
      currency: 'Rs. ',
      restaurant_name: 'Restaurant',
    })
  );
}

export async function POST(req: NextRequest) {
  try {
    let payload: Record<string, any> = {};
    const contentType = req.headers.get('content-type') || '';

    if (contentType.includes('multipart/form-data')) {
      const formData = await req.formData();
      formData.forEach((value, key) => {
        // If file, keep track or convert
        if (typeof value === 'string') {
          payload[key] = value;
        } else if (value instanceof Blob) {
          // Keep name or path reference if existing
          payload[key] = (value as File).name;
        }
      });
    } else {
      payload = await req.json();
    }

    // Forward to Laravel if online
    if (await checkLaravelOnline()) {
      try {
        const authHeader = req.headers.get('authorization');
        await fetch(`${getLaravelApiBase()}/settings`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...(authHeader ? { Authorization: authHeader } : {}),
          },
          body: JSON.stringify(payload),
        });
      } catch {
        // Continue with local / Supabase save
      }
    }

    // Persist to Supabase settings table
    if (supabase) {
      try {
        for (const [key, value] of Object.entries(payload)) {
          if (value !== undefined && value !== null) {
            await supabase.from('settings').upsert(
              {
                key,
                value: String(value),
                updated_at: new Date().toISOString(),
              },
              { onConflict: 'key' }
            );
          }
        }
      } catch (err) {
        console.warn('Supabase settings upsert error:', err);
      }
    }

    const updated = buildSettingsResponse(payload);
    return NextResponse.json({
      message: 'Settings updated successfully',
      settings: updated,
      ...updated,
    });
  } catch (err: any) {
    return NextResponse.json(
      { message: err.message || 'Failed to update settings' },
      { status: 500 }
    );
  }
}

export async function PATCH(req: NextRequest) {
  return POST(req);
}
