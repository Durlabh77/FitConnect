import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { MemoryRouter } from 'react-router';
import { describe, expect, it } from 'vitest';
import { FormField } from '../app/components/ui/form-field';
import { AccountPlaceholder } from '../app/components/account-placeholder';
import { ErrorState, EmptyState, LoadingIndicator } from '../app/components/ui/states';

describe('accessible reusable UI', () => {
  it('associates labels, hints and validation errors with native input semantics', () => {
    const markup = renderToStaticMarkup(
      createElement(FormField, {
        id: 'email',
        label: 'Email',
        required: true,
        type: 'email',
        description: 'Use your email',
        error: 'Enter an email',
      }),
    );
    expect(markup).toContain('for="email"');
    expect(markup).toContain('aria-describedby="email-hint email-error"');
    expect(markup).toContain('aria-invalid="true"');
    expect(markup).toContain('role="alert"');
    expect(markup).toContain('required=""');
  });
  it('exposes honest disabled account previews and distinct loading/error/empty states', () => {
    const markup = renderToStaticMarkup(
      createElement(MemoryRouter, {}, createElement(AccountPlaceholder, { registration: true })),
    );
    expect(markup).toContain('<fieldset disabled=""');
    expect(markup).toContain('no details are collected or submitted');
    expect(markup).toContain('Registration not enabled');
    expect(
      renderToStaticMarkup(createElement(LoadingIndicator, { label: 'Loading services' })),
    ).toContain('role="status"');
    expect(
      renderToStaticMarkup(createElement(LoadingIndicator, { label: 'Checking', announce: false })),
    ).not.toContain('role="status"');
    expect(
      renderToStaticMarkup(
        createElement(ErrorState, { title: 'Try again', description: 'Unavailable' }),
      ),
    ).toContain('<h1>Try again</h1>');
    expect(
      renderToStaticMarkup(
        createElement(EmptyState, { title: 'No listings', description: 'Return later' }),
      ),
    ).toContain('No listings');
  });
});
