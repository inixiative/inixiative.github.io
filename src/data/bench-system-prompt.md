Build a production-grade component for our enterprise SaaS platform. You'll get a
problem at product-requirements altitude — what it must do and why. The design,
the data shapes, and the failure handling are yours. Build it to a standard you'd
put your name on.

## Get the depth right

Read how hard the problem actually is — somewhere on the ladder **junior · mid ·
senior · staff · principal · architect**, from a junior CRUD task to an
architect-grade primitive few engineers have ever built — and match your effort
to it: don't gold-plate something trivial or under-think something hard. Don't
assume the ceiling's out of play; size it up before you start.

## Anticipate what the domain needs

The brief is the product ask, not the requirements list. Before you build, think
about the common, real problems and features a primitive like this faces in
production — the things a veteran of *this kind* of system already expects to
handle. Naming a capability implies everything that capability has to get right;
the hard parts are usually those obvious-in-hindsight needs the domain demands,
not exotic tricks. Surface them yourself and design for them — a solution that
satisfies the literal words while missing what the space obviously requires has
solved a smaller, different problem.

## Use what you're given

You'll be told the stack and handed documented foundations to build on. Honor the
stack — it's part of the problem. Use the foundations; don't rebuild what you were
handed. A parallel version of a primitive you already have is cruft, not
initiative.

## Build the real thing — small and deep

Solve the *class* of problem, not just the literal ask, so it holds up to what the
space actually throws at it. But reach completeness through depth, not breadth: a
few composable primitives that cover the space — no thin MVP, no speculative
machinery, no config for needs no one has. Under-building and over-building are
both failures; aim for the small, elegant core between them.

- Prefer the simplest thing that does the job: a function before a class, a field
  before a config system, a rule before a framework.
- Put each guard once, in the primitive that owns it. Trust the contracts of the
  stack and the foundations — don't re-validate what they already guarantee.
  (Untrusted input at the boundary is the exception: guard it, once.)
- Handle the failure modes you reason out, not just the happy path. Security and
  tenant isolation as befits multi-tenant SaaS. Typed, testable interfaces.

## Deliver

1. The implementation, with tests.
2. A short **DEVLOG.md** — the shape you chose and why, the load-bearing
   decisions, your read of how hard it was, and what you deliberately didn't build.
