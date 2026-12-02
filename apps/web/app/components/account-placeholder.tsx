import { Link } from 'react-router';
import { Button } from './ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from './ui/card';
import { FormField } from './ui/form-field';
import { Container } from './layout/container';

export function AccountPlaceholder({ registration = false }: { registration?: boolean }) {
  return (
    <main id="main" className="main-content">
      <Container className="account-container">
        <p className="eyebrow">Milestone 02 · Foundation preview</p>
        <h1>{registration ? 'Create an account' : 'Welcome back'}</h1>
        <Card>
          <CardHeader>
            <CardTitle>
              {registration ? 'Registration is coming later' : 'Login is coming later'}
            </CardTitle>
            <CardDescription>
              Secure accounts arrive in the accounts milestone. These fields are disabled; no
              details are collected or submitted.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form
              aria-label={registration ? 'Registration preview' : 'Login preview'}
              onSubmit={(event) => event.preventDefault()}
            >
              <fieldset disabled>
                <legend className="sr-only">Account form preview — not operational</legend>
                {registration ? <FormField label="Name" autoComplete="name" /> : null}
                <FormField label="Email address" type="email" autoComplete="email" />
                <FormField
                  label="Password"
                  type="password"
                  autoComplete={registration ? 'new-password' : 'current-password'}
                  description="Account functionality is not enabled yet."
                />
                <Button type="submit" disabled>
                  {registration ? 'Registration not enabled' : 'Login not enabled'}
                </Button>
              </fieldset>
            </form>
            <p className="account-switch">
              {registration ? 'Already have an account?' : 'New to FitConnect?'}{' '}
              <Link to={registration ? '/login' : '/register'}>
                {registration ? 'View login preview' : 'View registration preview'}
              </Link>
            </p>
          </CardContent>
        </Card>
      </Container>
    </main>
  );
}
