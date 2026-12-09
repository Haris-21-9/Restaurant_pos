import { useState } from "react";
import { Link } from "@tanstack/react-router";
import {
  Search,
  Download,
  Plus,
  Pencil,
  Trash2,
  Eye,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { toast } from "sonner";
import templateData from "@/lib/metor/template-data.json";
import { foods } from "@/lib/metor/data";
import { StaggerContainer, StaggerItem } from "@/components/animations";
import "./AdminPages.css";

type Table = { headers: string[]; rows: string[][] };
const data: Record<string, { tables: Table[]; headings: string[] }> = templateData;

export function DataTable({ slug }: { slug: string }) {
  const table = data[slug]?.tables[0] ?? { headers: ["Name", "Status", "Date"], rows: [] };
  const [rows, setRows] = useState(table.rows);
  const [search, setSearch] = useState("");
  const [page, setPage] = useState(0);
  const [size, setSize] = useState(8);
  const [selected, setSelected] = useState<string[] | null>(null);
  const [editing, setEditing] = useState(false);
  const [filter, setFilter] = useState("All");

  const filtered = rows.filter(
    (r) =>
      r.join(" ").toLowerCase().includes(search.toLowerCase()) &&
      (filter === "All" || r.some((c) => c === filter)),
  );

  const pageCount = Math.max(1, Math.ceil(filtered.length / size));
  const statusIndex = table.headers.findIndex((h) => h.toLowerCase().includes("status"));
  const statusValues =
    statusIndex >= 0 ? Array.from(new Set(rows.map((r) => r[statusIndex] ?? ""))) : [];
  const addPath =
    slug === "product-listing"
      ? "/product-add-edit"
      : slug === "categories-listing"
        ? "/categories-add-edit"
        : undefined;

  const exportCsv = () => {
    const csv = [table.headers, ...filtered]
      .map((r) => r.map((c) => `"${c.replaceAll('"', '""')}"`).join(","))
      .join("\n");
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([csv], { type: "text/csv" }));
    a.download = `metor-${slug}.csv`;
    a.click();
    URL.revokeObjectURL(a.href);
    toast.success("Export downloaded");
  };

  return (
    <section className="metor-panel">
      <div className="admin-toolbar">
        <div className="admin-search">
          <Search size={16} />
          <input
            aria-label="Search records"
            placeholder="Search..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setPage(0);
            }}
          />
        </div>
        <div className="admin-toolbar-actions">
          {statusValues.length > 0 && (
            <select
              aria-label="Filter by status"
              value={filter}
              onChange={(e) => {
                setFilter(e.target.value);
                setPage(0);
              }}
            >
              <option value="All">All Status</option>
              {statusValues.map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          )}
          <Button variant="outline" size="sm" onClick={exportCsv}>
            <Download /> Export
          </Button>
          {addPath ? (
            <Button size="sm" asChild>
              <Link to={addPath}>
                <Plus /> Add New
              </Link>
            </Button>
          ) : (
            <Button
              size="sm"
              onClick={() => {
                setSelected(
                  table.headers.map((h) => (h.toLowerCase().includes("status") ? "Active" : "")),
                );
                setEditing(true);
              }}
            >
              <Plus /> Add New
            </Button>
          )}
        </div>
      </div>

      <div className="admin-table-wrap">
        <table className="admin-table">
          <thead className="bg-slate-900 text-slate-200">
            <tr>
              {table.headers.map((h, i) => (
                <th key={i} className="bg-slate-900 text-slate-200">
                  {h === "Media Typee" ? "Media Type" : h}
                </th>
              ))}
            </tr>
          </thead>
          <StaggerContainer as="tbody" key={`${page}-${filter}-${search}`}>
            {filtered.slice(page * size, page * size + size).map((row, ri) => (
              <StaggerItem as="tr" key={(row[0] ?? "") + ri}>
                {table.headers.map((h, i) => (
                  <td key={i}>
                    {h.toLowerCase() === "action" ? (
                      <div className="row-actions">
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`View ${row[0]}`}
                          onClick={() => {
                            setSelected(row);
                            setEditing(false);
                          }}
                        >
                          <Eye />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Edit ${row[0]}`}
                          onClick={() => {
                            setSelected(row);
                            setEditing(true);
                          }}
                        >
                          <Pencil />
                        </Button>
                        <Button
                          size="icon"
                          variant="ghost"
                          aria-label={`Delete ${row[0]}`}
                          onClick={() => {
                            setRows(rows.filter((r) => r !== row));
                            setPage(0);
                            toast.success("Record removed");
                          }}
                        >
                          <Trash2 className="text-destructive" />
                        </Button>
                      </div>
                    ) : h.toLowerCase().includes("photo") ? (
                      <img
                        className="table-photo"
                        src={(foods[ri % foods.length] ?? foods[0]).image}
                        alt={row.find((x) => x.length > 3) ?? "Product"}
                      />
                    ) : h.toLowerCase().includes("status") ? (
                      <span
                        className={`status ${
                          /success|delivered|active|available|paid/i.test(row[i] ?? "") &&
                          !/unpaid/i.test(row[i] ?? "")
                            ? "status-success"
                            : /cancel|failed|overdue/i.test(row[i] ?? "")
                              ? "status-failed"
                              : "status-pending"
                        }`}
                      >
                        {row[i]}
                      </span>
                    ) : (
                      row[i]
                    )}
                  </td>
                ))}
              </StaggerItem>
            ))}
          </StaggerContainer>
        </table>
        {filtered.length === 0 && <div className="admin-empty">No records found</div>}
      </div>

      <div className="admin-pagination">
        <span>
          Showing {filtered.length ? page * size + 1 : 0} to{" "}
          {Math.min((page + 1) * size, filtered.length)} of {filtered.length} entries
        </span>
        <div className="admin-pagination-controls">
          <select
            aria-label="Rows per page"
            value={size}
            onChange={(e) => {
              setSize(Number(e.target.value));
              setPage(0);
            }}
          >
            {[8, 15, 25, 50].map((n) => (
              <option key={n}>{n}</option>
            ))}
          </select>
          <Button
            size="icon"
            variant="outline"
            aria-label="Previous page"
            disabled={page === 0}
            onClick={() => setPage(page - 1)}
          >
            <ChevronLeft />
          </Button>
          <Button size="sm">{page + 1}</Button>
          <Button
            size="icon"
            variant="outline"
            aria-label="Next page"
            disabled={page >= pageCount - 1}
            onClick={() => setPage(page + 1)}
          >
            <ChevronRight />
          </Button>
        </div>
      </div>

      <Dialog
        open={selected !== null}
        onOpenChange={(open) => {
          if (!open) setSelected(null);
        }}
      >
        <DialogContent className="max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>{editing ? "Edit Record" : "Record Details"}</DialogTitle>
          </DialogHeader>
          {selected && (
            <form
              onSubmit={(e) => {
                e.preventDefault();
                const original = rows.find((r) => r[0] === selected[0]);
                const updated = table.headers.map((_, i) =>
                  String(new FormData(e.currentTarget).get(`field-${i}`) ?? selected[i]),
                );
                setRows(
                  original ? rows.map((r) => (r === original ? updated : r)) : [updated, ...rows],
                );
                setSelected(null);
                toast.success("Record saved for this session");
              }}
            >
              <div className="admin-form-fields">
                {table.headers.map(
                  (h, i) =>
                    h.toLowerCase() !== "action" &&
                    !h.toLowerCase().includes("photo") && (
                      <label className="admin-field" key={i}>
                        {h}
                        {editing ? (
                          <input name={`field-${i}`} defaultValue={selected[i]} required={i < 2} />
                        ) : (
                          <span className="font-normal text-muted-foreground">{selected[i]}</span>
                        )}
                      </label>
                    ),
                )}
              </div>
              {editing && (
                <div className="admin-form-buttons">
                  <Button type="submit">Save Changes</Button>
                </div>
              )}
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
