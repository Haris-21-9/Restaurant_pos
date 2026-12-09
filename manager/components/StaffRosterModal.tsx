'use client';

import React from 'react';
import Image from 'next/image';
import { StaffMember } from '@/lib/types';
import styles from './StaffRosterModal.module.css';
import { Users, X, Clock } from 'lucide-react';

interface StaffRosterModalProps {
  staffList: StaffMember[];
  isOpen: boolean;
  onClose: () => void;
}

export default function StaffRosterModal({
  staffList,
  isOpen,
  onClose,
}: StaffRosterModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className={styles.modalOverlay}
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-labelledby="staff-roster-title"
    >
      <div className={styles.modalBox} onClick={(e) => e.stopPropagation()}>
        <div className={styles.modalHeader}>
          <div className={styles.titleArea}>
            <Users className={styles.headerIcon} />
            <div>
              <div className={styles.modalTitle} id="staff-roster-title">
                Active Staff & Shift Durations
              </div>
              <div className={styles.modalSubtitle}>
                Operational Supervision · Real-Time Station Roster
              </div>
            </div>
          </div>
          <button
            type="button"
            className={styles.closeButton}
            onClick={onClose}
            aria-label="Close roster"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className={styles.staffList}>
          {staffList.length === 0 ? (
            <div className="py-12 text-center text-sm text-slate-400">
              No staff members currently recorded in the active shift roster.
            </div>
          ) : (
            staffList.map((staff) => (
              <div key={staff.id} className={styles.staffCard}>
                <div className={styles.staffLeft}>
                  {staff.avatar ? (
                    <Image
                      src={staff.avatar}
                      alt={staff.name}
                      width={42}
                      height={42}
                      unoptimized
                      className={styles.avatar}
                      style={{ width: '42px', height: '42px', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="w-[42px] h-[42px] flex items-center justify-center bg-slate-800 text-sm font-semibold text-sky-400 rounded-full shrink-0">
                      {staff.name.charAt(0) || 'S'}
                    </div>
                  )}
                  <div>
                    <div className={styles.staffName}>{staff.name}</div>
                    <div className={styles.staffRole}>{staff.role}</div>
                    <div className={styles.staffStation}>{staff.assignedStation}</div>
                  </div>
                </div>

                <div className={styles.staffRight}>
                  <div className={styles.durationBox}>
                    <span className={styles.durationLabel}>Shift Duration</span>
                    <div className="flex items-center gap-1">
                      <Clock className="w-3.5 h-3.5 text-sky-400" />
                      <span className={styles.durationValue}>{staff.shiftDuration}</span>
                    </div>
                  </div>

                  <span
                    className={`${styles.statusTag} ${
                      staff.status === 'active'
                        ? styles.statusActive
                        : staff.status === 'break'
                        ? styles.statusBreak
                        : styles.statusOvertime
                    }`}
                  >
                    {staff.status}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
