/**
 * Consistent page heading used at the top of every content page.
 */
export default function PageHeader({ title, description }) {
  return (
    <section>
      <h2 className="text-2xl font-bold tracking-tight">{title}</h2>
      {description && (
        <p className="mt-1 text-muted-foreground">{description}</p>
      )}
    </section>
  );
}
