export default function AdminHero({ title, subtitle }) {
  return (
    <section className="hero small-hero">
      <div className="hero-content">
        <h1>{title}</h1>
        <p>{subtitle}</p>
      </div>
    </section>
  );
}
