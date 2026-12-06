import React from "react";
import TaskKanban from "../components/tasks/TaskKanban";
import { motion } from "framer-motion";

export default function MeetingTasksPage() {
  return (
    <motion.div
      initial="hidden" animate="show"
      variants={{ hidden: {}, show: { transition: { staggerChildren: 0.08 } } }}
      className="max-w-6xl mx-auto px-4 py-8"
    >
      <motion.div variants={{ hidden: { opacity: 0, y: 18 }, show: { opacity: 1, y: 0 } }} className="mb-6">
        <h1 className="headline text-3xl">Tareas de reunión</h1>
        <p className="muted-text mt-1">Tablero Kanban · Arrastra las tarjetas para cambiar el estado</p>
      </motion.div>

      <TaskKanban />
    </motion.div>
  );
}