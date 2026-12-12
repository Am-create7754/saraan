import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <section className="container-x grid min-h-[80vh] place-items-center pt-24 text-center">
      <div>
        <p className="eyebrow">404</p>
        <h1 className="mt-4 text-6xl">This surface isn't laid yet</h1>
        <p className="mt-4 text-taupe">The page you were looking for doesn't exist.</p>
        <div className="mt-8 flex justify-center gap-3">
          <Link to="/" className="btn-primary">Back home</Link>
          <Link to="/collections" className="btn-ghost">Browse tiles</Link>
        </div>
      </div>
    </section>
  );
}
