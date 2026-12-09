import { motion, type HTMLMotionProps, type Variants } from "framer-motion";
import { type ReactNode } from "react";

/**
 * 1. PageTransition Wrapper
 * Smooth fade-in and subtle slide-up (y: 10 -> 0) on page loads. Fast 0.3s easeOut transition.
 */
export function PageTransition({
  children,
  className = "",
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: -6 }}
      transition={{ duration: 0.3, ease: "easeOut" }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

export { motion, AnimatePresence } from "framer-motion";

/**
 * 2. StaggerContainer & StaggerItem Wrappers
 * Cascading waterfall animation for POS order tables, list rows, and data grids.
 */
export const containerVariants = {
  hidden: { opacity: 0 },
  show: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.02,
    },
  },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.02,
    },
  },
};

export const itemVariants = {
  hidden: { opacity: 0, y: 8 },
  show: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: "easeOut",
    },
  },
  visible: {
    opacity: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: {
      duration: 0.2,
      ease: "easeIn",
    },
  },
};

export const tableContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.02,
    },
  },
};

export const tableRowVariants: Variants = {
  hidden: { opacity: 0, y: 8, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: {
      duration: 0.22,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    y: -4,
    transition: {
      duration: 0.2,
      ease: "easeIn",
    },
  },
};

export const gridContainerVariants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: {
      staggerChildren: 0.05,
      delayChildren: 0.03,
    },
  },
};

export const gridCardVariants = {
  hidden: { opacity: 0, scale: 0.96, y: 12 },
  visible: {
    opacity: 1,
    scale: 1,
    y: 0,
    transition: {
      duration: 0.25,
      ease: "easeOut",
    },
  },
  exit: {
    opacity: 0,
    scale: 0.95,
    transition: {
      duration: 0.2,
      ease: "easeIn",
    },
  },
};

export function StaggerContainer({
  children,
  className = "",
  as = "div",
  ...props
}: {
  children: ReactNode;
  className?: string;
  as?: any;
} & HTMLMotionProps<"div">) {
  const Component: any = (motion as any)[as] || motion.div;
  return (
    <Component
      variants={containerVariants}
      initial="hidden"
      animate="show"
      className={className}
      {...(props as any)}
    >
      {children}
    </Component>
  );
}

export function StaggerItem({
  children,
  className = "",
  as = "div",
  ...props
}: {
  children: ReactNode;
  className?: string;
  as?: any;
} & HTMLMotionProps<"div">) {
  const Component: any = (motion as any)[as] || motion.div;
  return (
    <Component variants={itemVariants} className={className} {...(props as any)}>
      {children}
    </Component>
  );
}

/**
 * 3. AnimatedCard & AnimatedButton
 * Micro-interactive scaling (1.02 on hover, 0.98 on tap) with snappy easeOut easing.
 */
export function AnimatedCard({
  children,
  className = "",
  onClick,
  ...props
}: {
  children: ReactNode;
  className?: string;
  onClick?: () => void;
} & HTMLMotionProps<"article">) {
  return (
    <motion.article
      whileHover={{ scale: 1.02, transition: { duration: 0.2, ease: "easeOut" } }}
      whileTap={{ scale: 0.98 }}
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </motion.article>
  );
}

export function AnimatedButton({
  children,
  className = "",
  onClick,
  ...props
}: {
  children: ReactNode;
  className?: string;
  onClick?: (e: any) => void;
} & HTMLMotionProps<"button">) {
  return (
    <motion.button
      whileHover={{ scale: 1.02, transition: { duration: 0.18, ease: "easeOut" } }}
      whileTap={{ scale: 0.96 }}
      onClick={onClick}
      className={className}
      {...props}
    >
      {children}
    </motion.button>
  );
}
