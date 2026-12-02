import type { ReactNode } from "react";
import type {
  IndicatorMetadata,
  MetadataBlock,
  MetadataInline,
} from "@/content/indicators";

function Inline({ content }: { content: MetadataInline }) {
  if (typeof content === "string") return <>{content}</>;
  return (
    <>
      {content.map((segment, i) => {
        let node: ReactNode = segment.text;
        if (segment.style === "italic") node = <em>{node}</em>;
        if (segment.weight === "bold" || segment.weight === "semibold")
          node = <strong>{node}</strong>;
        return (
          <span key={i}>
            {segment.href ? (
              <a
                className="underline underline-offset-4"
                href={segment.href}
                target="_blank"
                rel="noreferrer"
              >
                {node}
              </a>
            ) : (
              node
            )}
          </span>
        );
      })}
    </>
  );
}

export function MetadataContent({ blocks }: { blocks: MetadataBlock[] }) {
  return (
    <div className="space-y-4 leading-7 app-text-color">
      {blocks.map((block, i) => {
        switch (block.type) {
          case "paragraph":
            return (
              <p key={i}>
                <Inline content={block.content} />
              </p>
            );
          case "heading":
            return (
              <h4 key={i} className="pt-2 font-semibold">
                {block.text}
              </h4>
            );
          case "list": {
            const List = block.ordered ? "ol" : "ul";
            return (
              <List
                key={i}
                className={`space-y-2 pl-6 ${block.ordered ? "list-decimal" : "list-disc"}`}
              >
                {block.items.map((item, j) => (
                  <li key={j}>
                    <Inline content={item} />
                  </li>
                ))}
              </List>
            );
          }
          case "table":
            return (
              <div key={i} className="overflow-x-auto">
                <table className="w-full border-collapse text-left text-sm">
                  {block.caption && (
                    <caption className="mb-2 text-left font-semibold">
                      {block.caption}
                    </caption>
                  )}
                  <thead>
                    <tr>
                      {block.columns.map((column, j) => (
                        <th
                          key={j}
                          scope="col"
                          className="border-b border-[color:var(--border)] px-3 py-2"
                        >
                          {column}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {block.rows.map((row, j) => (
                      <tr key={j}>
                        {row.map((cell, k) => (
                          <td
                            key={k}
                            className="border-b border-[color:var(--border)] px-3 py-2"
                          >
                            <Inline content={cell} />
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            );
          case "equation":
            return (
              <figure
                key={i}
                className="rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)] p-4"
              >
                <figcaption className="text-sm font-semibold">
                  {block.label}
                </figcaption>
                <p className="overflow-x-auto py-4 font-mono text-lg">
                  {block.expression}
                </p>
                {block.variables && (
                  <dl className="space-y-2 text-sm">
                    {block.variables.map((variable) => (
                      <div key={variable.symbol} className="flex gap-3">
                        <dt className="min-w-16 font-mono">
                          {variable.symbol}
                        </dt>
                        <dd>{variable.meaning}</dd>
                      </div>
                    ))}
                  </dl>
                )}
              </figure>
            );
        }
      })}
    </div>
  );
}

function Section({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-3">
      <h3 className="text-base font-semibold app-text-color">{title}</h3>
      {children}
    </section>
  );
}

function Disclosure({
  title,
  children,
}: {
  title: string;
  children: ReactNode;
}) {
  return (
    <details className="rounded-lg border border-[color:var(--border)] bg-[color:var(--surface)]">
      <summary className="cursor-pointer px-4 py-3 font-semibold app-text-color">
        {title}
      </summary>
      <div className="space-y-6 border-t border-[color:var(--border)] p-4">
        {children}
      </div>
    </details>
  );
}

export function IndicatorMetadataDetails({
  metadata,
  compact = false,
}: {
  metadata: IndicatorMetadata;
  compact?: boolean;
}) {
  const { spatial } = metadata;
  return (
    <div className="space-y-6">
      <dl className="grid gap-4 rounded-lg bg-[color:var(--surface)] p-4 sm:grid-cols-3">
        {[
          ["Unit / scale", metadata.unit],
          ["Resolution", spatial.resolution],
          ["Coverage", spatial.scope],
        ].map(([label, value]) => (
          <div key={label}>
            <dt className="text-xs uppercase tracking-wide app-muted">
              {label}
            </dt>
            <dd className="mt-1 text-sm font-medium app-text-color">{value}</dd>
          </div>
        ))}
      </dl>
      <Section title="Definition">
        <MetadataContent blocks={metadata.description} />
      </Section>
      <Section title="Why it matters">
        <MetadataContent blocks={metadata.rationale} />
      </Section>
      <Disclosure title="Methodology and input data">
        <Section title="Input data">
          <MetadataContent blocks={metadata.inputData} />
        </Section>
        <Section title="Calculation process">
          <MetadataContent blocks={metadata.calculationProcess} />
        </Section>
      </Disclosure>
      {!compact && (
        <>
          <Disclosure title="Dataset and spatial details">
            <dl className="grid gap-4 text-sm sm:grid-cols-2">
              {[
                ["Date of creation", metadata.created],
                ["Spatial representation", spatial.representation],
                ["Reference system", spatial.referenceSystem],
              ].map(([label, value]) => (
                <div key={label}>
                  <dt className="app-muted">{label}</dt>
                  <dd className="mt-1 font-medium app-text-color">{value}</dd>
                </div>
              ))}
            </dl>
            <section className="space-y-3 rounded-lg border border-[color:var(--border)] p-4">
              <h3 className="text-sm font-semibold app-text-color">Extent</h3>
              <p className="text-xs app-muted">
                {spatial.referenceSystem} · Coordinates in {spatial.extent.unit}
              </p>
              <dl className="grid grid-cols-2 gap-4 text-sm">
                {(["north", "south", "west", "east"] as const).map(
                  (direction) => (
                    <div key={direction}>
                      <dt className="capitalize app-muted">{direction}</dt>
                      <dd className="mt-1 font-medium tabular-nums app-text-color">
                        {spatial.extent[direction].toLocaleString("en-GB")}{" "}
                        {spatial.extent.unit}
                      </dd>
                    </div>
                  ),
                )}
              </dl>
            </section>
            <Section title="Keywords">
              <ul className="flex flex-wrap gap-2">
                {metadata.keywords.map((keyword) => (
                  <li
                    key={keyword}
                    className="rounded-full border border-[color:var(--border)] px-3 py-1 text-xs app-text-color"
                  >
                    {keyword}
                  </li>
                ))}
              </ul>
            </Section>
            <Section title="Contacts">
              {metadata.contacts.map((contact) => (
                <address
                  key={contact.organisation}
                  className="space-y-1 text-sm not-italic app-text-color"
                >
                  <p className="font-semibold">{contact.organisation}</p>
                  <p>{contact.address}</p>
                  {contact.email && (
                    <p>
                      <a
                        className="underline underline-offset-4"
                        href={`mailto:${contact.email}`}
                      >
                        {contact.email}
                      </a>
                    </p>
                  )}
                  {contact.phone && <p>{contact.phone}</p>}
                </address>
              ))}
            </Section>
          </Disclosure>
          <Section title="References">
            <ol className="space-y-4 text-sm leading-6 app-text-color">
              {metadata.references.map((reference, i) => (
                <li
                  key={i}
                  className="border-l-2 border-[color:var(--border)] pl-4"
                >
                  <Inline content={reference.citation} />
                  {reference.href && (
                    <a
                      className="mt-1 block break-words underline underline-offset-4 app-accent-text"
                      href={reference.href}
                      target="_blank"
                      rel="noreferrer"
                    >
                      {reference.href.replace("https://doi.org/", "doi: ")}
                    </a>
                  )}
                </li>
              ))}
            </ol>
          </Section>
        </>
      )}
    </div>
  );
}
