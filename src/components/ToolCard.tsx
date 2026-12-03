import Link from "next/link";
import { Tool, toolPath, getCategory } from "@/lib/tools";

export default function ToolCard({ tool, action }: { tool: Tool; action?: React.ReactNode }) {
  return (
    <div className="card group relative flex flex-col p-4 transition hover:-translate-y-0.5 hover:border-brand hover:shadow-sm">
      <Link href={toolPath(tool)} className="absolute inset-0" aria-label={tool.name} />
      <div className="flex items-start justify-between">
        <span className="grid h-11 w-11 place-items-center rounded-lg bg-brand-soft text-2xl">{tool.icon}</span>
        {action && <div className="relative z-10">{action}</div>}
      </div>
      <h3 className="mt-3 font-semibold group-hover:text-brand">{tool.name}</h3>
      <p className="mt-1 text-sm text-muted">{tool.short}</p>
      <span className="mt-3 text-xs font-medium uppercase tracking-wide text-brand">{getCategory(tool.category)?.name}</span>
    </div>
  );
}
