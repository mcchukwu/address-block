import { SERVICES } from "./content";
import { STATE_STYLE } from "./status-style";

export function ServiceList() {
  return (
    <ul data-testid="status-services" className="grid gap-3 pl-0">
      {SERVICES.map((service) => {
        const style = STATE_STYLE[service.state];
        const Icon = style.icon;

        return (
          <li
            key={service.id}
            data-testid={`status-service-${service.id}`}
            className="list-none rounded-lg border border-border bg-card p-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="font-medium">{service.name}</p>
              <span
                className={`inline-flex items-center gap-1.5 text-xs font-medium ${style.tone}`}
              >
                <Icon aria-hidden="true" className="size-4" />
                {style.label}
              </span>
            </div>
            <p className="mt-2 text-sm text-muted-foreground">
              {service.detail}
            </p>
          </li>
        );
      })}
    </ul>
  );
}

export function AlwaysAvailableList() {
  return (
    <ul className="grid gap-3 pl-0 sm:grid-cols-2">
      <li className="list-none rounded-lg border border-border bg-card p-4">
        <p className="font-medium">Four words and short codes</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Computed on your device, including offline.
        </p>
      </li>
      <li className="list-none rounded-lg border border-border bg-card p-4">
        <p className="font-medium">Saved places and settings</p>
        <p className="mt-1 text-sm text-muted-foreground">
          Stored in this browser, not on a server.
        </p>
      </li>
    </ul>
  );
}
