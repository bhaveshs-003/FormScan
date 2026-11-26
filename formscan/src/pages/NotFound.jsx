import { Link } from 'react-router-dom';
import { EmptyState } from '../components/ui';

export default function NotFound() {
  return (
    <div className="page">
      <EmptyState icon="🧭" title="Page not found" action={<Link className="btn btn-primary" to="/forms">Go to forms</Link>}>
        The page you’re looking for doesn’t exist or has moved.
      </EmptyState>
    </div>
  );
}
