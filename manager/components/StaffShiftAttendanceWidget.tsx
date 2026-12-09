'use client';

import React from 'react';
import Image from 'next/image';
import { StaffMember } from '@/lib/types';
import styles from './StaffShiftAttendanceWidget.module.css';
import { Users, Clock, ShieldCheck } from 'lucide-react';

interface StaffShiftAttendanceWidgetProps {
  staffList: StaffMember[];
  onViewAll?: () => void;
}

export default function StaffShiftAttendanceWidget({
  staffList,
  onViewAll,
}: StaffShiftAttendanceWidgetProps) {
  const getStatusBadge = (status: StaffMember['status']) => {
    switch (status) {
      case 'active':
        return <span className={`${styles.statusBadge} ${styles.badgeActive}`}>Active</span>;
      case 'break':
        return <span className={`${styles.statusBadge} ${styles.badgeBreak}`}>On Break</span>;
      case 'overtime':
        return <span className={`${styles.statusBadge} ${styles.badgeOvertime}`}>Overtime</span>;
    }
  };

  return (
    <div className={styles.card} id="staff-shifts-widget">
      {/* Header */}
      <div className={styles.header}>
        <div className={styles.titleRow}>
          <Users className="w-4 h-4 text-amber-400" />
          <h2 className={styles.title}>Shift & Attendance Logs</h2>
        </div>
        <span className={styles.countBadge}>
          {staffList.filter((s) => s.status === 'active').length} on duty
        </span>
      </div>

      <p className={styles.subtitle}>
        Real-time staff duration & station allocation oversight
      </p>

      {/* Staff List */}
      <div className={styles.staffList}>
        {staffList.length === 0 ? (
          <div className="py-8 text-center text-sm text-slate-400">
            No staff members currently clocked in on shift.
          </div>
        ) : (
          staffList.slice(0, 5).map((member) => (
            <div key={member.id} className={styles.staffRow}>
              {/* Avatar & Info */}
              <div className={styles.staffLeft}>
                <div className={styles.avatarBox}>
                  {member.avatar ? (
                    <Image
                      src={member.avatar}
                      alt={member.name}
                      width={34}
                      height={34}
                      unoptimized
                      className={styles.avatarImg}
                      style={{ width: '34px', height: '34px', objectFit: 'cover' }}
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-slate-800 text-xs font-semibold text-sky-400 rounded-full">
                      {member.name.charAt(0) || 'S'}
                    </div>
                  )}
                  <span
                    className={`${styles.statusDot} ${
                      member.status === 'active'
                        ? styles.dotActive
                        : member.status === 'break'
                        ? styles.dotBreak
                        : styles.dotOvertime
                    }`}
                  />
                </div>

                <div className={styles.staffMeta}>
                  <span className={styles.staffName}>{member.name}</span>
                  <span className={styles.staffStation}>{member.assignedStation}</span>
                </div>
              </div>

              {/* Shift & Status */}
              <div className={styles.staffRight}>
                <div className={styles.shiftDuration}>
                  <Clock className="w-3 h-3 text-slate-400" />
                  <span>{member.shiftDuration}</span>
                </div>
                {getStatusBadge(member.status)}
              </div>
            </div>
          ))
        )}
      </div>

      {/* Footer view roster button */}
      {onViewAll && (
        <button
          type="button"
          onClick={onViewAll}
          className={styles.viewRosterBtn}
        >
          View Full Staff Roster ({staffList.length} Staff)
        </button>
      )}
    </div>
  );
}
