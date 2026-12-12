// The building blocks and developer experience, read by /building-blocks (plain) and
// /building-blocks/technical (specifics). Two groups (Aron, 2026-11-02): building blocks ship in
// your product, in dependency order from the bottom up (field-map → json-rules → permissions →
// transitions → rules-builder); developer experience never ships in your product.

export type Piece = {
  name: string;
  /** One line for anyone: what it does for you. */
  plain: string;
  /** The technical page's one-line summary. */
  line: string;
  /** Checkable specifics for the technical page. */
  points: string[];
  /** Where the code and docs live. */
  links: { label: string; href: string }[];
  demo?: string;
};

const gh = (repo: string) => `https://github.com/inixiative/${repo}`;
const npm = (name: string) => `https://www.npmjs.com/package/@inixiative/${name}`;
const pkgLinks = (name: string) => [
  { label: "README", href: `${gh(name)}#readme` },
  { label: "npm", href: npm(name) },
];
const tdoc = (file: string) => `https://github.com/inixiative/template/blob/main/docs/claude/${file}`;

export const packages: Piece[] = [
  {
    name: "field-map",
    plain: "Reads your schema so every library knows which fields and relationships a rule can use.",
    line: "Your Prisma or JSON schema, readable at runtime.",
    points: [
      "readPrismaClientV6 and readPrismaClientV7 read a generated Prisma client. fieldMapFromJsonSchema converts a JSON Schema to the same format.",
      "relationsOf, relationForeignKey, columnsOf and pickColumns let rules and permissions walk your data graph without reaching into Prisma's internals.",
    ],
    links: pkgLinks("field-map"),
  },
  {
    name: "json-rules",
    plain: "Write a rule once, such as \"only managers on this team\", and check it in the app or when searching the database.",
    line: "One rule that runs in memory, in Prisma and in SQL.",
    points: [
      "One rule AST: check evaluates it in memory, toPrisma turns it into a Prisma where, and toWhereSql into a SQL WHERE clause for PostgreSQL or MySQL.",
      "Rules are plain JSON. Store them, send them, let a tenant write one.",
      "Operators, paths and bindings (bindRule, listBindings) are type-checked against your models.",
    ],
    links: pkgLinks("json-rules"),
  },
  {
    name: "permissions",
    plain: "A project lead delegates approval to a teammate. If the lead loses that authority, the grant stops working on the next check, even if the teammate passed it on. Your app checks its own records without a separate permissions database.",
    line: "RBAC, ABAC and ReBAC in one engine, decided on your own records.",
    points: [
      "makeRebacCheck evaluates permissions on your own records. With makeHydrator you supply a batch loader for related records. There’s no separate relationship store to keep in sync.",
      "Entitlements and delegates: a grant is checked again against whoever granted it, every time it is used. You can only hand on what you could do yourself.",
      "Rules are json-rules, down to a rule a tenant writes on one record.",
      "A small core you can read. Its runtime dependencies are field-map, json-rules and lodash-es.",
    ],
    links: [...pkgLinks("permissions"), { label: "Compare permissions engines", href: `${gh("permissions")}/blob/main/COMPARISON.md` }],
  },
  {
    name: "transitions",
    plain: "Checks which moves your state machine allows, such as changing a request from pending to approved. Your app stores the state and makes the change.",
    line: "State machine guards written in json-rules.",
    points: [
      "Use eligible to query records matching the starting conditions and available to list candidate actions. Call checkTransition with an authorization function to check the proposed move and its permissions.",
      "makeAuthorize hands each side's permission rule to @inixiative/permissions.",
      "Workflow rules and permission rules are written in the same language.",
    ],
    links: pkgLinks("transitions"),
  },
  {
    name: "rules-builder",
    plain: "Lets people build rules visually. You choose which fields to expose and how the controls look.",
    line: "A headless rule builder that only offers what the engine can run.",
    points: [
      "useRuleBuilder is a React hook that builds conditions against the fields and operators the engine supports. Bring your own components.",
      "useTransitionBuilder builds transitions the same way; parseSavedRule and stringifySavedRule store what people build.",
    ],
    links: pkgLinks("rules-builder"),
    demo: "/rules-builder/",
  },
];

export const developerExperience: Piece[] = [
  {
    name: "atlas",
    plain: "Keeps a map of what is where in your code, and fails the build when the map goes out of date.",
    line: "A codebase map that can't drift.",
    points: [
      "Reads @atlas annotations and checks them against a concept registry your repo owns.",
      "The atlas check command fails CI when an annotation no longer matches the code.",
    ],
    links: pkgLinks("atlas"),
  },
  {
    name: "gloss",
    plain: "Keeps notes about the code out of the code, and hands them to an agent when it reads that file.",
    line: "Agent commentary kept out of your code.",
    points: [
      "The agent records what it found useful, or what you want kept, as a gloss beside the symbol. In law, a gloss is a note in the margin that explains a text.",
      "Glosses live in a mirrored tree: src/foo.ts gets .gloss/src/foo.ts.md. checkRepo and fileStaleness report glosses that no longer match their code.",
    ],
    links: pkgLinks("gloss"),
  },
  {
    name: "config",
    plain: "Gives every project the same tools and settings, and checks they stay in step.",
    line: "One shared toolchain, and the theme.",
    points: [
      "TypeScript, Biome and tsup presets, plus a version manifest every repo checks in CI.",
      "Ships the shared theme this site is drawn in.",
    ],
    links: pkgLinks("config"),
  },
  {
    name: "worktrees",
    plain: "Run several copies of a project side by side, one per branch or agent, without them colliding.",
    line: "Comes with template: bun run worktree:create.",
    points: [
      "Each worktree gets its own Postgres databases, Redis database, storage buckets and ports (scripts/worktree/create.sh); worktree:destroy frees them.",
      "--skip-db makes an edit-only worktree that needs no Docker.",
    ],
    links: [{ label: "Scripts", href: tdoc("SCRIPTS.md") }],
  },
  {
    name: "init",
    plain: "A guided setup that creates a new project's accounts and services and keeps their secrets safe.",
    line: "Comes with template: bun run init.",
    points: [
      "A terminal app (init/) that provisions GitHub, PlanetScale, Railway, Vercel, Cloudflare and Resend, and keeps their secrets in Infisical.",
    ],
    links: [{ label: "Init", href: tdoc("INIT_SCRIPT_PATTERNS.md") }],
  },
  {
    name: "CI rules",
    plain: "Automatic checks that stop code that rebuilds something the project already has.",
    line: "Comes with template: run by bun run check.",
    points: [
      "Repo-owned rules in scripts/ci/rules/ fail on a raw lock, a raw transaction, a second middleware chain and similar bypasses of existing systems.",
      "doc-freshness fails when a doc names a path, symbol or line that no longer exists.",
    ],
    links: [{ label: "Scripts", href: tdoc("SCRIPTS.md") }],
  },
];

/** What a product built from template does on day one, in plain words. */
export const templatePlain = [
  "People sign in with email, with an account they already have elsewhere, or with keys for scripts.",
  "They work in organizations and teams, each with its own roles.",
  "Each person sees and changes only what they're allowed to.",
  "Sensitive data stays encrypted, and the keys can be replaced on a schedule.",
  "Changes to the records you choose are kept in a log, with who made each one.",
  "Slow work runs in the background, and screens update live.",
  "Your product emails people and tells other systems when something happens.",
  "Admin and superadmin screens are included.",
];

/** The same, with names and where it's written. */
export const templateTechnical: { title: string; body: string; href: string }[] = [
  { title: "Sign-in", body: "BetterAuth for email/password and OAuth, then an ES256 JWT per person; API tokens for scripts. No session cookies.", href: tdoc("AUTH.md") },
  { title: "Tenancy", body: "Organizations and spaces, each with memberships and roles (owner, admin, member); a space membership needs the org membership first.", href: tdoc("PERMISSIONS.md") },
  { title: "Permissions", body: "Declarative rules over the data graph, checked by the permissions package.", href: tdoc("PERMISSIONS.md") },
  { title: "Field-level encryption", body: "AES-256-GCM per field, declared in the ENCRYPTED_MODELS registry; the rotateEncryptionKeys job re-encrypts records on a stale key.", href: tdoc("ENCRYPTION.md") },
  { title: "Audit log", body: "Models listed in AUDIT_ENABLED_MODELS get an immutable trail of every mutation, with its actor and subject.", href: `${tdoc("HOOKS.md")}#audit-log` },
  { title: "Background jobs", body: "makeJob, makeSingletonJob and makeSupersedingJob on BullMQ, staged jobs that fan out and wait, and rolling caches.", href: tdoc("JOBS.md") },
  { title: "Webhooks", body: "Subscriptions per organization or space, RSA-SHA256 signatures, delivery through jobs with retries and tracking.", href: tdoc("JOBS.md") },
  { title: "Live data", body: "Authenticated WebSockets with open/snapshot/append/close data streams and authorized query channels over Redis pub/sub.", href: tdoc("WEBSOCKETS.md") },
  { title: "Email", body: "Stored MJML templates and components, a planner that picks the template, preferences and verification.", href: tdoc("COMMUNICATIONS.md") },
  { title: "Routes write their own contract", body: "Add a route and controller; it registers itself, emits OpenAPI 3.1 and regenerates a typed SDK.", href: tdoc("API_ROUTES.md") },
  { title: "Responses checked against the spec", body: "A controller can only send the responses its route declares, and payloads are validated at runtime.", href: tdoc("API_ROUTES.md") },
  { title: "Errors as a system", body: "One error body everywhere, with guidance per status and request correlation.", href: tdoc("ERRORS.md") },
];

/** One purchase limit, from editing the rule to applying it. */
export const composition: { name: string; does: string; href?: string }[] = [
  {
    name: "Choose the fields.",
    does: "Your app uses field-map to read the purchase schema. You let the team set a limit on the amount and keep team membership as a separate requirement.",
  },
  {
    name: "Build the rule.",
    does: "With rules-builder, the team chooses “amount is less than $500” on screen. You can also write that condition directly in JSON.",
    href: "/rules-builder/",
  },
  {
    name: "Find matching purchases.",
    does: "Use json-rules to check one purchase or filter a list in memory. To find every match in the database, compile the condition to a Prisma or SQL query.",
  },
  {
    name: "Check who can approve.",
    does: "In permissions, combine that condition with team membership. A $400 purchase meets the limit. Someone outside the team still can’t approve it under this rule.",
  },
  {
    name: "Check the change of state.",
    does: "Use transitions to allow a move from pending to approved only when the person has permission. If the team lowers the limit to $300, the same $400 purchase no longer qualifies.",
  },
];

/** Starting a product from template, in order (/building-blocks, "Starting a product from template"). */
export const templateStart: { step: string; command?: string; detail: string }[] = [
  {
    step: "Create your own repository from it.",
    detail: "Template is a GitHub template repository under MIT, so the new repository is yours, every line of it.",
  },
  {
    step: "Run it on your machine.",
    command: "bun run setup && bun run local",
    detail: "Setup installs the packages, starts Postgres, Redis and file storage in Docker, and seeds the database. Local runs the API with the web, admin and superadmin apps.",
  },
  {
    step: "Put it online when you are ready.",
    command: "bun run init",
    detail: "A guided setup creates the project's accounts on GitHub, PlanetScale, Railway, Vercel, Cloudflare and Resend, and keeps their secrets in Infisical.",
  },
  {
    step: "Build your product on top.",
    detail: "Add your own models and routes. Each route registers itself and regenerates the typed API client, and who may use a new model is a few rules in the permissions schema.",
  },
];

/** What you own once you start from template. */
export const templateOwn = [
  "All of the code, in your repository. Change any of it, including the parts that came with template.",
  "The building blocks, as MIT packages from npm that you update when you choose.",
  "Docs written for people and for coding agents, and the repo's Foundry setup, so an agent working in your product is reminded of what is already there.",
];
