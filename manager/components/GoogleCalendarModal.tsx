'use client';

import React, { useState, useEffect, useMemo, useCallback } from 'react';
import styles from './GoogleCalendarModal.module.css';
import {
  Calendar as CalendarIcon,
  ChevronLeft,
  ChevronRight,
  Plus,
  X,
  Trash2,
  Clock,
  Tag,
  AlertCircle,
  FileText,
  CalendarDays,
  ListFilter,
  Check,
  Building,
} from 'lucide-react';

export interface CalendarEvent {
  id: string;
  title: string;
  date: string; // YYYY-MM-DD
  startTime: string; // HH:MM
  endTime: string; // HH:MM
  category: 'shifts' | 'meeting' | 'inspection' | 'inventory' | 'vip' | 'maintenance';
  color: string;
  description?: string;
  location?: string;
  createdAt?: string;
}

interface GoogleCalendarModalProps {
  isOpen: boolean;
  onClose: () => void;
  onEventsCountChange?: (count: number) => void;
}

const CATEGORIES: {
  key: CalendarEvent['category'];
  label: string;
  defaultColor: string;
}[] = [
  { key: 'shifts', label: 'Shift Coverage', defaultColor: '#1a73e8' },
  { key: 'meeting', label: 'Staff Briefing', defaultColor: '#10b981' },
  { key: 'inspection', label: 'Safety & Audit', defaultColor: '#f59e0b' },
  { key: 'inventory', label: 'Produce Delivery', defaultColor: '#8b5cf6' },
  { key: 'vip', label: 'VIP Dining Event', defaultColor: '#ec4899' },
  { key: 'maintenance', label: 'Kitchen Service', defaultColor: '#06b6d4' },
];

const COLOR_PALETTE = [
  '#1a73e8', // Google Blue
  '#10b981', // Emerald
  '#f59e0b', // Amber
  '#8b5cf6', // Violet
  '#ec4899', // Pink
  '#06b6d4', // Cyan
  '#ea4335', // Google Red
];

const STORAGE_KEY = 'restaurant_manager_google_events_v2';

// Helper to format Date to YYYY-MM-DD in local time
function toLocalDateStr(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

// Generate rich initial events for manager floor operations
function generateDefaultEvents(): CalendarEvent[] {
  const today = new Date();
  const makeDate = (offsetDays: number) => {
    const d = new Date(today);
    d.setDate(today.getDate() + offsetDays);
    return toLocalDateStr(d);
  };

  return [
    {
      id: 'evt-1',
      title: 'Morning Floor Briefing & Shift Handover',
      date: makeDate(0),
      startTime: '09:00',
      endTime: '09:30',
      category: 'meeting',
      color: '#10b981',
      location: 'Front Counter',
      description: 'Review expected table reservations, floor stations, and cashier drawer counts.',
    },
    {
      id: 'evt-2',
      title: 'Midday Cashier Settlement & POS Audit',
      date: makeDate(0),
      startTime: '14:00',
      endTime: '14:45',
      category: 'shifts',
      color: '#1a73e8',
      location: 'POS Billing Stations',
      description: 'Audit live floor shift ledger, verify cash drops, and reconcile till totals.',
    },
    {
      id: 'evt-3',
      title: 'Weekly HACCP & Deep Kitchen Inspection',
      date: makeDate(1),
      startTime: '10:00',
      endTime: '11:30',
      category: 'inspection',
      color: '#f59e0b',
      location: 'Main Kitchen & Cold Storage',
      description: 'Walkthrough with head chef. Check walk-in freezer temperatures and sanitary logs.',
    },
    {
      id: 'evt-4',
      title: 'Fresh Farm Produce & Meat Supplier Delivery',
      date: makeDate(1),
      startTime: '07:30',
      endTime: '08:30',
      category: 'inventory',
      color: '#8b5cf6',
      location: 'Loading Bay 2',
      description: 'Inspect incoming dairy, poultry, and dry goods against inventory purchase orders.',
    },
    {
      id: 'evt-5',
      title: 'Weekend Peak Hours Floor Alignment',
      date: makeDate(2),
      startTime: '16:00',
      endTime: '17:00',
      category: 'shifts',
      color: '#1a73e8',
      location: 'Main Floor & Terrace',
      description: 'Double check server shift assignments and reserve backup cashier till.',
    },
    {
      id: 'evt-6',
      title: 'Corporate VIP Banquet Dining Room Setup',
      date: makeDate(3),
      startTime: '18:00',
      endTime: '21:00',
      category: 'vip',
      color: '#ec4899',
      location: 'Private Room 1',
      description: 'Exclusive 24-cover corporate banquet. Custom pre-fixed tasting menu.',
    },
    {
      id: 'evt-7',
      title: 'Espresso Bar & Grinder Calibration Maintenance',
      date: makeDate(5),
      startTime: '23:00',
      endTime: '23:45',
      category: 'maintenance',
      color: '#06b6d4',
      location: 'Barista Station',
      description: 'Routine descaling, group head cleaning, and pump pressure alignment.',
    },
  ];
}

export default function GoogleCalendarModal({
  isOpen,
  onClose,
  onEventsCountChange,
}: GoogleCalendarModalProps) {
  // Use deterministic baseline during prerender, hydrated in useEffect to avoid Next.js 16 prerender errors
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date(2026, 10, 1));
  const [selectedDateStr, setSelectedDateStr] = useState<string>('2026-11-01');
  const [todayDateStr, setTodayDateStr] = useState<string>('2026-11-01');
  const [todayDayNumber, setTodayDayNumber] = useState<number>(1);
  const [events, setEvents] = useState<CalendarEvent[]>([]);
  const [activeView, setActiveView] = useState<'month' | 'upcoming'>('month');
  const [isAddDrawerOpen, setIsAddDrawerOpen] = useState(false);
  const [selectedCategoryFilter, setSelectedCategoryFilter] = useState<string>('all');

  // Client-side initialization for dynamic current time
  useEffect(() => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDateStr(toLocalDateStr(now));
    setTodayDateStr(toLocalDateStr(now));
    setTodayDayNumber(now.getDate());
  }, []);

  // Form State
  const [formTitle, setFormTitle] = useState('');
  const [formDate, setFormDate] = useState('');
  const [formStartTime, setFormStartTime] = useState('09:00');
  const [formEndTime, setFormEndTime] = useState('10:00');
  const [formCategory, setFormCategory] = useState<CalendarEvent['category']>('shifts');
  const [formColor, setFormColor] = useState('#1a73e8');
  const [formLocation, setFormLocation] = useState('');
  const [formDesc, setFormDesc] = useState('');
  const [formError, setFormError] = useState('');

  // Load events from LocalStorage or initialize with defaults
  useEffect(() => {
    try {
      const stored = localStorage.getItem(STORAGE_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Array.isArray(parsed) && parsed.length > 0) {
          setEvents(parsed);
          onEventsCountChange?.(parsed.length);
          return;
        }
      }
      const initial = generateDefaultEvents();
      setEvents(initial);
      localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      onEventsCountChange?.(initial.length);
    } catch {
      const initial = generateDefaultEvents();
      setEvents(initial);
    }
  }, [onEventsCountChange]);

  // Persist helper
  const persistEvents = useCallback((updated: CalendarEvent[]) => {
    setEvents(updated);
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch (err) {
      console.warn('Failed to save calendar events:', err);
    }
  }, []);

  // Sync count to parent
  useEffect(() => {
    onEventsCountChange?.(events.length);
  }, [events, onEventsCountChange]);

  // Close on Escape key
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (isAddDrawerOpen) {
          setIsAddDrawerOpen(false);
        } else {
          onClose();
        }
      }
    };
    if (isOpen) {
      window.addEventListener('keydown', handleKeyDown);
    }
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isAddDrawerOpen, onClose]);

  // Current Month / Year strings
  const currentMonthName = useMemo(() => {
    return currentDate.toLocaleString('default', { month: 'long', year: 'numeric' });
  }, [currentDate]);

  const todayStr = todayDateStr;

  // Month navigation
  const handlePrevMonth = () => {
    setCurrentDate((prev) => {
      const n = new Date(prev);
      n.setMonth(n.getMonth() - 1);
      return n;
    });
  };

  const handleNextMonth = () => {
    setCurrentDate((prev) => {
      const n = new Date(prev);
      n.setMonth(n.getMonth() + 1);
      return n;
    });
  };

  const handleJumpToday = () => {
    const now = new Date();
    setCurrentDate(now);
    setSelectedDateStr(toLocalDateStr(now));
  };

  // Build Month Calendar Days Matrix (Mon - Sun standard)
  const calendarDays = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();

    const firstDayOfMonth = new Date(year, month, 1);
    const lastDayOfMonth = new Date(year, month + 1, 0);

    // Monday is index 0 in our week: 0: Mon, 1: Tue, 2: Wed, 3: Thu, 4: Fri, 5: Sat, 6: Sun
    const dayOfWeek = firstDayOfMonth.getDay();
    const startDayOffset = (dayOfWeek + 6) % 7;

    const days: {
      date: Date;
      dateStr: string;
      isCurrentMonth: boolean;
      isToday: boolean;
    }[] = [];

    // Preceding month days
    for (let i = startDayOffset; i > 0; i--) {
      const d = new Date(year, month, 1 - i);
      const str = toLocalDateStr(d);
      days.push({
        date: d,
        dateStr: str,
        isCurrentMonth: false,
        isToday: str === todayStr,
      });
    }

    // Current month days
    const totalDays = lastDayOfMonth.getDate();
    for (let day = 1; day <= totalDays; day++) {
      const d = new Date(year, month, day);
      const str = toLocalDateStr(d);
      days.push({
        date: d,
        dateStr: str,
        isCurrentMonth: true,
        isToday: str === todayStr,
      });
    }

    // Trailing days to fill standard 35 or 42 grid cells
    const remaining = (7 - (days.length % 7)) % 7;
    for (let i = 1; i <= remaining; i++) {
      const d = new Date(year, month + 1, i);
      const str = toLocalDateStr(d);
      days.push({
        date: d,
        dateStr: str,
        isCurrentMonth: false,
        isToday: str === todayStr,
      });
    }

    return days;
  }, [currentDate, todayStr]);

  // Map events to date strings
  const eventsByDate = useMemo(() => {
    const map: Record<string, CalendarEvent[]> = {};
    events.forEach((evt) => {
      if (!map[evt.date]) {
        map[evt.date] = [];
      }
      map[evt.date].push(evt);
    });
    // Sort chronologically by startTime
    Object.keys(map).forEach((k) => {
      map[k].sort((a, b) => a.startTime.localeCompare(b.startTime));
    });
    return map;
  }, [events]);

  // Filtered upcoming events list
  const upcomingEvents = useMemo(() => {
    let list = [...events];
    if (selectedCategoryFilter !== 'all') {
      list = list.filter((e) => e.category === selectedCategoryFilter);
    }
    // Sort chronologically
    list.sort((a, b) => {
      if (a.date !== b.date) return a.date.localeCompare(b.date);
      return a.startTime.localeCompare(b.startTime);
    });
    return list;
  }, [events, selectedCategoryFilter]);

  // Open Add Event Drawer
  const openAddDrawer = (targetDateStr?: string) => {
    const dStr = targetDateStr || selectedDateStr || todayStr;
    setFormDate(dStr);
    setFormTitle('');
    setFormStartTime('09:00');
    setFormEndTime('10:00');
    setFormCategory('shifts');
    setFormColor('#1a73e8');
    setFormLocation('Main Restaurant');
    setFormDesc('');
    setFormError('');
    setIsAddDrawerOpen(true);
  };

  // Submit new event
  const handleSaveEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formTitle.trim()) {
      setFormError('Event title is required');
      return;
    }
    if (!formDate) {
      setFormError('Please select a valid date');
      return;
    }

    const newEvt: CalendarEvent = {
      id: `evt-${Date.now()}-${Math.random().toString(36).substr(2, 4)}`,
      title: formTitle.trim(),
      date: formDate,
      startTime: formStartTime || '09:00',
      endTime: formEndTime || '10:00',
      category: formCategory,
      color: formColor,
      location: formLocation.trim() || undefined,
      description: formDesc.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const updated = [newEvt, ...events];
    persistEvents(updated);
    setSelectedDateStr(formDate);
    setIsAddDrawerOpen(false);
  };

  // Delete event
  const handleDeleteEvent = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    const updated = events.filter((ev) => ev.id !== id);
    persistEvents(updated);
  };

  if (!isOpen) return null;

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContainer} onClick={(e) => e.stopPropagation()}>
        {/* Google Calendar Header */}
        <header className={styles.modalHeader}>
          <div className={styles.headerLeft}>
            {/* Google Calendar Favicon Badge */}
            <div className={styles.gCalFavicon} title="Google Calendar Integration">
              <span className={styles.gCalMonthTop}>
                {currentDate.toLocaleString('default', { month: 'short' })}
              </span>
              <span className={styles.gCalDayNum}>{todayDayNumber}</span>
            </div>

            <div className={styles.headerTitleBox}>
              <h2 className={styles.modalTitle}>
                Operational Shift & Floor Calendar
              </h2>
              <p className={styles.modalSubtitle}>
                Google Calendar standard scheduling, upcoming shift briefs, inspections & events
              </p>
            </div>
          </div>

          {/* Navigation Controls: Today, <, >, Month Display */}
          <div className={styles.navControls}>
            <button
              type="button"
              className={styles.todayBtn}
              onClick={handleJumpToday}
              title="Jump to current date"
            >
              Today
            </button>
            <button
              type="button"
              className={styles.navArrowBtn}
              onClick={handlePrevMonth}
              title="Previous month"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <button
              type="button"
              className={styles.navArrowBtn}
              onClick={handleNextMonth}
              title="Next month"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
            <span className={styles.currentMonthDisplay}>{currentMonthName}</span>
          </div>

          {/* Action buttons & View Switcher */}
          <div className={styles.headerRight}>
            <div className={styles.viewSwitchGroup}>
              <button
                type="button"
                className={`${styles.viewSwitchBtn} ${
                  activeView === 'month' ? styles.viewSwitchBtnActive : ''
                }`}
                onClick={() => setActiveView('month')}
              >
                <CalendarDays className="w-3.5 h-3.5" />
                Month
              </button>
              <button
                type="button"
                className={`${styles.viewSwitchBtn} ${
                  activeView === 'upcoming' ? styles.viewSwitchBtnActive : ''
                }`}
                onClick={() => setActiveView('upcoming')}
              >
                <ListFilter className="w-3.5 h-3.5" />
                Upcoming ({events.length})
              </button>
            </div>

            <button
              type="button"
              className={styles.addEventBtn}
              onClick={() => openAddDrawer()}
              title="Create new event"
            >
              <Plus className="w-4 h-4" />
              <span>Add Event</span>
            </button>

            <button
              type="button"
              className={styles.closeBtn}
              onClick={onClose}
              title="Close calendar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </header>

        {/* Modal Body */}
        <div className={styles.modalBody}>
          {/* Main Month Grid */}
          <section className={styles.calendarMain}>
            <div className={styles.weekdaysHeader}>
              <span className={styles.weekdayLabel}>Mon</span>
              <span className={styles.weekdayLabel}>Tue</span>
              <span className={styles.weekdayLabel}>Wed</span>
              <span className={styles.weekdayLabel}>Thu</span>
              <span className={styles.weekdayLabel}>Fri</span>
              <span className={styles.weekdayLabel}>Sat</span>
              <span className={styles.weekdayLabel}>Sun</span>
            </div>

            <div className={styles.daysGrid}>
              {calendarDays.map((dayItem, idx) => {
                const dayEvents = eventsByDate[dayItem.dateStr] || [];
                const isSelected = selectedDateStr === dayItem.dateStr;

                return (
                  <div
                    key={`${dayItem.dateStr}-${idx}`}
                    className={`${styles.dayCell} ${
                      !dayItem.isCurrentMonth ? styles.dayCellOtherMonth : ''
                    } ${isSelected ? styles.dayCellSelected : ''}`}
                    onClick={() => {
                      setSelectedDateStr(dayItem.dateStr);
                    }}
                  >
                    <div className={styles.dayCellHeader}>
                      <span
                        className={`${styles.dayNumber} ${
                          dayItem.isToday ? styles.dayNumberToday : ''
                        }`}
                      >
                        {dayItem.date.getDate()}
                      </span>
                      <button
                        type="button"
                        className={styles.addQuickEventBtn}
                        onClick={(e) => {
                          e.stopPropagation();
                          openAddDrawer(dayItem.dateStr);
                        }}
                        title={`Add event on ${dayItem.dateStr}`}
                      >
                        <Plus className="w-3 h-3" />
                      </button>
                    </div>

                    {/* Event chips */}
                    <div className={styles.eventChipsList}>
                      {dayEvents.slice(0, 2).map((evt) => (
                        <div
                          key={evt.id}
                          className={styles.eventChip}
                          style={{ backgroundColor: evt.color }}
                          title={`${evt.startTime} - ${evt.title}`}
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedDateStr(evt.date);
                          }}
                        >
                          <span>{evt.startTime}</span>
                          <span>{evt.title}</span>
                        </div>
                      ))}
                      {dayEvents.length > 2 && (
                        <span className={styles.moreEventsChip}>
                          +{dayEvents.length - 2} more
                        </span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {/* Upcoming Events Sidebar */}
          <aside className={styles.upcomingSidebar}>
            <div className={styles.sidebarHeader}>
              <h3 className={styles.sidebarTitle}>
                <Clock className="w-4 h-4 text-sky-500" />
                Upcoming Events
              </h3>
              <span className={styles.eventCounterBadge}>
                {upcomingEvents.length} scheduled
              </span>
            </div>

            <div className={styles.eventsListScroll}>
              {upcomingEvents.length === 0 ? (
                <div className={styles.emptyEventsState}>
                  <AlertCircle className="emptyIcon" />
                  <p>No upcoming events found.</p>
                  <button
                    type="button"
                    className={styles.todayBtn}
                    onClick={() => openAddDrawer()}
                  >
                    + Schedule First Event
                  </button>
                </div>
              ) : (
                upcomingEvents.map((evt) => (
                  <div
                    key={evt.id}
                    className={styles.eventCard}
                    style={{ borderLeftColor: evt.color }}
                  >
                    <div className={styles.eventCardHeader}>
                      <h4 className={styles.eventCardTitle}>{evt.title}</h4>
                      <button
                        type="button"
                        className={styles.deleteEventBtn}
                        onClick={(e) => handleDeleteEvent(evt.id, e)}
                        title="Delete event"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className={styles.eventCardMeta}>
                      <span className={styles.eventMetaItem}>
                        <CalendarIcon className="w-3 h-3 text-sky-500" />
                        {evt.date}
                      </span>
                      <span className={styles.eventMetaItem}>
                        <Clock className="w-3 h-3 text-emerald-500" />
                        {evt.startTime} - {evt.endTime}
                      </span>
                      <span
                        className={styles.eventCategoryPill}
                        style={{
                          backgroundColor: `${evt.color}15`,
                          color: evt.color,
                        }}
                      >
                        <Tag className="w-2.5 h-2.5" />
                        {evt.category}
                      </span>
                    </div>

                    {evt.location && (
                      <div className={styles.eventMetaItem} style={{ fontSize: '0.72rem', color: '#64748b' }}>
                        <Building className="w-3 h-3" />
                        {evt.location}
                      </div>
                    )}

                    {evt.description && (
                      <p className={styles.eventDesc}>{evt.description}</p>
                    )}
                  </div>
                ))
              )}
            </div>
          </aside>

          {/* Add Event Drawer / Sub-Modal */}
          {isAddDrawerOpen && (
            <div className={styles.formDrawer}>
              <div className={styles.formHeader}>
                <h3 className={styles.formTitle}>
                  <Plus className="w-4 h-4 text-sky-500" />
                  Add Calendar Event
                </h3>
                <button
                  type="button"
                  className={styles.closeBtn}
                  onClick={() => setIsAddDrawerOpen(false)}
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveEvent} className={styles.formBody}>
                {formError && (
                  <div
                    style={{
                      padding: '8px 12px',
                      borderRadius: 8,
                      backgroundColor: 'rgba(239, 68, 68, 0.1)',
                      color: '#ef4444',
                      fontSize: '0.78rem',
                      fontWeight: 600,
                    }}
                  >
                    {formError}
                  </div>
                )}

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <FileText className="w-3.5 h-3.5" />
                    Event Title *
                  </label>
                  <input
                    type="text"
                    required
                    className={styles.formInput}
                    placeholder="e.g. Weekend Rush Staff Briefing"
                    value={formTitle}
                    onChange={(e) => setFormTitle(e.target.value)}
                    autoFocus
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <CalendarIcon className="w-3.5 h-3.5" />
                    Event Date *
                  </label>
                  <input
                    type="date"
                    required
                    className={styles.formInput}
                    value={formDate}
                    onChange={(e) => setFormDate(e.target.value)}
                  />
                </div>

                <div className={styles.timeRow}>
                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      <Clock className="w-3.5 h-3.5" />
                      Start Time
                    </label>
                    <input
                      type="time"
                      className={styles.formInput}
                      value={formStartTime}
                      onChange={(e) => setFormStartTime(e.target.value)}
                    />
                  </div>

                  <div className={styles.formGroup}>
                    <label className={styles.formLabel}>
                      <Clock className="w-3.5 h-3.5" />
                      End Time
                    </label>
                    <input
                      type="time"
                      className={styles.formInput}
                      value={formEndTime}
                      onChange={(e) => setFormEndTime(e.target.value)}
                    />
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <Tag className="w-3.5 h-3.5" />
                    Operational Category
                  </label>
                  <div className={styles.categoryGrid}>
                    {CATEGORIES.map((cat) => (
                      <button
                        key={cat.key}
                        type="button"
                        className={`${styles.categorySelectBtn} ${
                          formCategory === cat.key ? styles.categorySelectBtnActive : ''
                        }`}
                        onClick={() => {
                          setFormCategory(cat.key);
                          setFormColor(cat.defaultColor);
                        }}
                      >
                        <span
                          style={{
                            width: 8,
                            height: 8,
                            borderRadius: '50%',
                            backgroundColor: cat.defaultColor,
                          }}
                        />
                        {cat.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Event Color</label>
                  <div className={styles.colorPickerRow}>
                    {COLOR_PALETTE.map((c) => (
                      <button
                        key={c}
                        type="button"
                        className={`${styles.colorSwatch} ${
                          formColor === c ? styles.colorSwatchActive : ''
                        }`}
                        style={{ backgroundColor: c }}
                        onClick={() => setFormColor(c)}
                      >
                        {formColor === c && <Check className="w-3 h-3 text-white m-auto" />}
                      </button>
                    ))}
                  </div>
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>
                    <Building className="w-3.5 h-3.5" />
                    Location / Floor Station
                  </label>
                  <input
                    type="text"
                    className={styles.formInput}
                    placeholder="e.g. Main Kitchen, POS Till 2, Terrace"
                    value={formLocation}
                    onChange={(e) => setFormLocation(e.target.value)}
                  />
                </div>

                <div className={styles.formGroup}>
                  <label className={styles.formLabel}>Description & Notes</label>
                  <textarea
                    className={styles.formTextarea}
                    placeholder="Add operational notes or guidelines for floor team..."
                    value={formDesc}
                    onChange={(e) => setFormDesc(e.target.value)}
                  />
                </div>

                <div className={styles.formFooter}>
                  <button
                    type="button"
                    className={styles.cancelBtn}
                    onClick={() => setIsAddDrawerOpen(false)}
                  >
                    Cancel
                  </button>
                  <button type="submit" className={styles.saveEventBtn}>
                    Save Event
                  </button>
                </div>
              </form>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
