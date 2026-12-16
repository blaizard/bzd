# Accounts

Web application to handle user accounts, authentication, permissions, information and subscriptions.

## Mission

This web application deals with the following:

- Authentication (delegated to external identity providers, configured under `idp` and `adminEmails` in the backend config)

The OIDC redirect URI is `<url>/api/v1/auth/oidc/callback`.

## Test

```bash
bazel run //apps/accounts/backend --config=dev -- --test-data
```

### Test Stripe

```bash
stripe listen --forward-to http://localhost:8080/api/v1/stripe
stripe trigger payment_intent.succeeded
stripe trigger checkout.session.completed
stripe trigger customer.subscription.deleted
```

### Serverless

This demonstrates server-less authentication.

Run the application example.

```bash
bazel run //apps/accounts/example/serverless --config=dev -- --port 8081
```

### Server

This demonstrates a typical frontend/backend application authentication.
Run the application example.

```bash
bazel run //apps/accounts/example/server --config=dev
```

## Push the docker image

```bash
bazel run apps/accounts:push --config=prod
```
