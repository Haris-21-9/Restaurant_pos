import React, { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { X, CheckSquare, Loader2, Sparkles } from "lucide-react";
import { toast } from "sonner";
import { CreateTodoInput, SourceTerminal, TodoCategory, TodoPriority } from "../../types";
import "./CreateTodoModal.css";

interface CreateTodoModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSubmit?: (input: CreateTodoInput) => Promise<void>;
  onCreateTask?: (input: CreateTodoInput) => Promise<void>;
}

export const CreateTodoModal: React.FC<CreateTodoModalProps> = ({
  isOpen,
  onClose,
  onSubmit,
  onCreateTask,
}) => {
  const [mounted, setMounted] = useState(false);
  const [title, setTitle] = useState("");
  const [description, setDescription] = useState("");
  const [terminal, setTerminal] = useState<SourceTerminal>("ADMIN");
  const [category, setCategory] = useState<TodoCategory>("CUSTOM_TASK");
  const [priority, setPriority] = useState<TodoPriority>("Medium");
  const [relatedEntityId, setRelatedEntityId] = useState("");
  const [amount, setAmount] = useState<string>("");
  const [dueDate, setDueDate] = useState<string>("");
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) {
      toast.error("Please enter a task title.");
      return;
    }

    setIsSubmitting(true);
    try {
      const metadata: Record<string, any> = {};
      if (amount && Number(amount) > 0) {
        metadata["amount"] = Number(amount);
      }

      const input: CreateTodoInput = {
        title: title.trim(),
        source_terminal: terminal,
        category,
        priority,
        status: "pending",
      };
      if (description.trim()) input.description = description.trim();
      if (dueDate) input.due_date = new Date(dueDate).toISOString();
      if (relatedEntityId.trim()) input.related_entity_id = relatedEntityId.trim();
      if (Object.keys(metadata).length > 0) input.metadata = metadata;

      const submitHandler = onSubmit || onCreateTask;
      if (submitHandler) {
        await submitHandler(input);
      }

      // Reset
      setTitle("");
      setDescription("");
      setTerminal("ADMIN");
      setCategory("CUSTOM_TASK");
      setPriority("Medium");
      setRelatedEntityId("");
      setAmount("");
      setDueDate("");
      onClose();
    } catch (err: any) {
      toast.error(err.message || "Failed to create task.");
    } finally {
      setIsSubmitting(false);
    }
  };

  if (!isOpen || !mounted) return null;

  return createPortal(
    <div className="todo-modal-overlay" onClick={onClose} role="dialog" aria-modal="true">
      <div className="todo-modal-card" onClick={(e) => e.stopPropagation()}>
        {/* Header */}
        <div className="todo-modal-header">
          <h3>
            <CheckSquare size={18} className="text-blue-500" />
            <span>Create New Operational Task</span>
          </h3>
          <button type="button" className="btn-modal-close" onClick={onClose} title="Close modal">
            <X size={16} />
          </button>
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit}>
          <div className="todo-modal-body">
            {/* Task Title */}
            <div className="todo-form-field">
              <label>Task Title *</label>
              <input
                type="text"
                required
                placeholder="e.g. Settle COD Cash - Rider Farhan"
                className="todo-input-text font-semibold"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
              />
            </div>

            {/* Description */}
            <div className="todo-form-field">
              <label>Description &amp; Context</label>
              <textarea
                placeholder="Details of the operational requirement, order details, etc."
                className="todo-textarea-input"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
              />
            </div>

            {/* Terminal & Category */}
            <div className="todo-grid-2">
              <div className="todo-form-field">
                <label>Source Terminal *</label>
                <select
                  className="todo-select-input"
                  value={terminal}
                  onChange={(e) => setTerminal(e.target.value as SourceTerminal)}
                >
                  <option value="ADMIN">ADMIN (Backoffice)</option>
                  <option value="DELIVERY">DELIVERY (Fleet/Riders)</option>
                  <option value="POS">POS (Front Counter)</option>
                  <option value="KITCHEN">KITCHEN (KDS Prep)</option>
                  <option value="MANAGER">MANAGER (Floor Supervisor)</option>
                  <option value="SYSTEM">SYSTEM (Automated)</option>
                </select>
              </div>

              <div className="todo-form-field">
                <label>Category *</label>
                <select
                  className="todo-select-input"
                  value={category}
                  onChange={(e) => setCategory(e.target.value as TodoCategory)}
                >
                  <option value="CUSTOM_TASK">Custom Task</option>
                  <option value="CASH_SETTLEMENT">Cash Settlement</option>
                  <option value="TERMINAL_ERROR">Terminal Error</option>
                  <option value="INVENTORY_86">Inventory 86</option>
                  <option value="SHIFT_APPROVAL">Shift Approval</option>
                  <option value="ORDER_OVERRIDE">Order Override</option>
                </select>
              </div>
            </div>

            {/* Priority & Financial Amount */}
            <div className="todo-grid-2">
              <div className="todo-form-field">
                <label>Priority Level *</label>
                <select
                  className="todo-select-input font-bold"
                  value={priority}
                  onChange={(e) => setPriority(e.target.value as TodoPriority)}
                >
                  <option value="Urgent">Urgent (Immediate)</option>
                  <option value="High">High</option>
                  <option value="Medium">Medium</option>
                  <option value="Low">Low</option>
                </select>
              </div>

              <div className="todo-form-field">
                <label>Associated Amount (Rs.)</label>
                <input
                  type="number"
                  min="0"
                  placeholder="e.g. 5090"
                  className="todo-input-text font-mono"
                  value={amount}
                  onChange={(e) => setAmount(e.target.value)}
                />
              </div>
            </div>

            {/* Related Entity ID & Due Date */}
            <div className="todo-grid-2">
              <div className="todo-form-field">
                <label>Related Entity Ref</label>
                <input
                  type="text"
                  placeholder="e.g. Rider #12, Order #ORD-1092"
                  className="todo-input-text"
                  value={relatedEntityId}
                  onChange={(e) => setRelatedEntityId(e.target.value)}
                />
              </div>

              <div className="todo-form-field">
                <label>Due Date / Target Time</label>
                <input
                  type="datetime-local"
                  className="todo-input-text"
                  value={dueDate}
                  onChange={(e) => setDueDate(e.target.value)}
                />
              </div>
            </div>
          </div>

          {/* Footer */}
          <div className="todo-modal-footer">
            <button
              type="button"
              className="btn-cancel"
              onClick={onClose}
              disabled={isSubmitting}
            >
              Cancel
            </button>
            <button type="submit" className="btn-submit" disabled={isSubmitting}>
              {isSubmitting ? (
                <>
                  <Loader2 size={14} className="animate-spin" />
                  <span>Creating Task...</span>
                </>
              ) : (
                <>
                  <Sparkles size={14} />
                  <span>Create Task</span>
                </>
              )}
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

export default CreateTodoModal;

