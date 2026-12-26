import { ArrowLeft, Layers3 } from "lucide-react";

import { Link } from "react-router-dom";

interface PlaceholderProps {
  title: string;
  description: string;
}

export default function Placeholder({ title, description }: PlaceholderProps) {
  return (
    <div>
      <section className="page-heading">
        <div>
          <span className="technical-label">CONTENT MANAGEMENT</span>

          <h1>
            {title}
            <span>.</span>
          </h1>

          <p className="muted-text">{description}</p>
        </div>
      </section>

      <section className="dashboard-panel">
        <div className="empty-state placeholder-state">
          <Layers3 size={40} strokeWidth={1.2} />

          <h2>Editor under development.</h2>

          <p>
            This content management interface will be available in an upcoming
            implementation stage.
          </p>

          <Link to="/" className="button button-outline">
            <ArrowLeft size={16} />
            Back to overview
          </Link>
        </div>
      </section>
    </div>
  );
}
