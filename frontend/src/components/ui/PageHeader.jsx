export function PageHeader({ title, subtitle, icon: Icon, action }) {
  return (
    <div className="flex items-center justify-between mb-6">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="icon-box">
            <Icon size={20} className="text-brand" />
          </div>
        )}
        <div>
          <h1 className="text-xl font-bold text-[#1A1A1A]">{title}</h1>
          {subtitle && (
            <p className="muted-text mt-0.5">{subtitle}</p>
          )}
        </div>
      </div>
      {action && <div>{action}</div>}
    </div>
  );
}