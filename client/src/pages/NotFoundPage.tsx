import { Link } from 'react-router-dom';
import { AuthLayout } from '../layouts/AuthLayout';
import { BrandEmblem } from '../components/ui/BrandEmblem';
import { Button } from '../components/ui/Button';

export function NotFoundPage() {
  return (
    <AuthLayout>
      <div className="spatial-frame liquid-caustic rounded-[34px] p-8 text-center space-y-4">
        <div className="flex justify-center">
          <BrandEmblem size="lg" />
        </div>
        <div className="text-[42px] font-extrabold text-ruby-600 dark:text-ruby-400 tabular-nums leading-none">
          404
        </div>
        <h1 className="text-[18px] font-bold text-light-ink dark:text-dark-ink">
          Page not found
        </h1>
        <p className="text-[13px] text-light-muted dark:text-dark-muted">
          The page you requested does not exist in STARKOPS.
        </p>
        <div className="pt-2">
          <Link to="/">
            <Button variant="ruby">Return Home</Button>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
}
