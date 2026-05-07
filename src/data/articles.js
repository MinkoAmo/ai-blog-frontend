// ── Shared article mock data ──────────────────────────────────────────────────
export const ARTICLES = [
  {
    id: 1,
    title: "Building Scalable APIs with Node.js and GraphQL",
    author: "Minh Tuấn",
    initials: "MT",
    role: "Senior Backend Engineer",
    timeAgo: "2h ago",
    publishDate: "April 2, 2026",
    readTime: "8 min",
    likes: 24,
    comments: 5,
    bookmarks: 12,
    gradient: "from-violet-600 to-indigo-700",
    tags: ["Node.js", "GraphQL", "API", "Backend"],
    excerpt:
      "As applications grow in complexity, REST APIs begin to show their limits. GraphQL offers a smarter alternative — giving clients exactly the data they need, nothing more, nothing less.",
    content: [
      {
        type: "paragraph",
        text: "In modern web development, API design is more critical than ever. As systems scale, RESTful endpoints can become rigid and hard to maintain. GraphQL, developed by Meta, provides a flexible, self-documenting alternative built around a powerful type system.",
      },
      { type: "h2", id: "why-graphql", text: "Why GraphQL?" },
      {
        type: "paragraph",
        text: "Traditional REST APIs expose multiple endpoints, each returning a fixed data structure. Clients must either over-fetch (receiving more data than needed) or under-fetch (making multiple round trips). GraphQL consolidates this into a single endpoint that precisely returns what the client requested.",
      },
      {
        type: "blockquote",
        text: "GraphQL is a query language for your API, and a server-side runtime for executing queries using a type system you define for your data. — GraphQL Foundation",
      },
      { type: "h2", id: "setup", text: "Setting Up Your Node.js Server" },
      {
        type: "paragraph",
        text: "Start by creating a new Node.js project and installing Apollo Server — the most popular GraphQL runtime for Node. We'll also add nodemon for hot-reloading during development.",
      },
      {
        type: "code",
        lang: "bash",
        code: "npm init -y\nnpm install apollo-server graphql\nnpm install -D nodemon",
      },
      { type: "h2", id: "schema", text: "Defining Your Schema" },
      {
        type: "paragraph",
        text: "The schema is the contract between your server and clients. It defines every type, query, and mutation your API supports. Here's a minimal schema for a blog API:",
      },
      {
        type: "code",
        lang: "graphql",
        code: `type Post {
  id: ID!
  title: String!
  content: String!
  author: User!
  createdAt: String!
}

type User {
  id: ID!
  name: String!
  email: String!
  posts: [Post!]!
}

type Query {
  posts: [Post!]!
  post(id: ID!): Post
}

type Mutation {
  createPost(title: String!, content: String!): Post!
}`,
      },
      { type: "h2", id: "resolvers", text: "Writing Resolvers" },
      {
        type: "paragraph",
        text: "Resolvers are the functions that fulfill each field in your schema — they bridge your GraphQL layer with your actual data sources, whether that's a database, a REST API, or in-memory data.",
      },
      {
        type: "list",
        items: [
          "Query resolvers handle all read operations",
          "Mutation resolvers handle create, update, and delete",
          "Subscription resolvers manage real-time WebSocket events",
          "Use DataLoader to batch & cache DB calls and eliminate N+1 queries",
        ],
      },
      { type: "h2", id: "scaling", text: "Scaling in Production" },
      {
        type: "paragraph",
        text: "As your API grows, implement query complexity limits to prevent expensive queries, use persisted queries to reduce payload size, and add a Redis caching layer for frequently-requested data. Apollo Studio provides excellent observability tooling for monitoring production performance.",
      },
    ],
    commentList: [
      {
        id: 1,
        author: "Lan Anh",
        initials: "LA",
        gradient: "from-teal-500 to-cyan-600",
        timeAgo: "1h ago",
        text: "Excellent article! The DataLoader tip alone saved us from a major N+1 problem in production last quarter. Bookmarking this for the team.",
      },
      {
        id: 2,
        author: "Hoàng Nam",
        initials: "HN",
        gradient: "from-pink-500 to-rose-600",
        timeAgo: "30m ago",
        text: "Great introduction. Would love a follow-up covering real-time subscriptions and integrating Redis pub/sub.",
      },
    ],
  },

  {
    id: 2,
    title: "Mastering Tailwind CSS: Tips and Tricks for 2026",
    author: "Lan Anh",
    initials: "LA",
    role: "UI/UX Engineer",
    timeAgo: "5h ago",
    publishDate: "April 2, 2026",
    readTime: "6 min",
    likes: 18,
    comments: 3,
    bookmarks: 9,
    gradient: "from-teal-500 to-cyan-600",
    tags: ["Tailwind CSS", "CSS", "Frontend", "Design"],
    excerpt:
      "Tailwind's utility-first approach is now the industry standard. These advanced patterns will take your component styling from good to exceptional.",
    content: [
      {
        type: "paragraph",
        text: "Tailwind CSS has matured significantly. In 2026, virtually every modern frontend project uses it as a foundation. But there's a big gap between using Tailwind and using it well. These tips will bridge that gap.",
      },
      {
        type: "h2",
        id: "design-tokens",
        text: "CSS Variables as Design Tokens",
      },
      {
        type: "paragraph",
        text: "Tailwind's config is powerful, but pairing it with CSS custom properties gives you runtime-switchable tokens — perfect for dark/light themes without needing the darkMode plugin for every variant.",
      },
      {
        type: "code",
        lang: "css",
        code: `:root {\n  --color-surface: #0f0f1a;\n  --color-text: #f1f5f9;\n}\n\nhtml.light {\n  --color-surface: #f8fafc;\n  --color-text: #0f172a;\n}`,
      },
      { type: "h2", id: "cva", text: "Component Variants with CVA" },
      {
        type: "paragraph",
        text: "The `cva` (Class Variance Authority) library is a game-changer for building typed component variants. It eliminates conditional className logic and makes component APIs self-documenting.",
      },
      {
        type: "code",
        lang: "typescript",
        code: `import { cva } from "class-variance-authority";\n\nexport const button = cva(\n  "rounded-lg font-semibold transition-all",\n  {\n    variants: {\n      intent: {\n        primary: "bg-violet-600 text-white hover:bg-violet-500",\n        ghost: "bg-transparent border border-white/20 hover:bg-white/10",\n      },\n      size: {\n        sm: "px-3 py-1.5 text-sm",\n        md: "px-5 py-2.5 text-base",\n      },\n    },\n    defaultVariants: { intent: "primary", size: "md" },\n  }\n);`,
      },
      { type: "h2", id: "responsive", text: "Smarter Responsive Patterns" },
      {
        type: "paragraph",
        text: "Instead of stacking `sm:` `md:` `lg:` on every element, use container queries with `@container` support (now built into Tailwind v4) so components respond to their own size — not the viewport.",
      },
      {
        type: "list",
        items: [
          "Use `@container` for self-contained component breakpoints",
          "Prefer `gap-*` over margin utilities in flex/grid layouts",
          "Use `group` and `peer` for complex hover/focus interactions",
          "Leverage `data-*` attribute variants for JS-driven state styling",
        ],
      },
    ],
    commentList: [
      {
        id: 1,
        author: "Phúc Nguyên",
        initials: "PN",
        gradient: "from-amber-500 to-orange-600",
        timeAgo: "3h ago",
        text: "CVA changed how we build our design system. The type safety alone is worth switching from cn() string concatenation.",
      },
      {
        id: 2,
        author: "Đức Anh",
        initials: "ĐA",
        gradient: "from-blue-500 to-sky-600",
        timeAgo: "1h ago",
        text: "The CSS variables + Tailwind combo is how we handle theming in our monorepo. Works perfectly.",
      },
    ],
  },

  {
    id: 3,
    title: "React Server Components: A Deep Dive",
    author: "Hoàng Nam",
    initials: "HN",
    role: "React Core Contributor",
    timeAgo: "1d ago",
    publishDate: "April 3, 2026",
    readTime: "12 min",
    likes: 56,
    comments: 11,
    bookmarks: 28,
    gradient: "from-pink-500 to-rose-600",
    tags: ["React", "Next.js", "Performance", "SSR"],
    excerpt:
      "React Server Components fundamentally shift where rendering happens. Understanding the boundary between server and client is the most important skill in modern React development.",
    content: [
      {
        type: "paragraph",
        text: "React Server Components (RSC) are not just a performance optimization — they represent a new mental model for thinking about where code runs. After two years of production use, the patterns have solidified and the benefits are undeniable.",
      },
      { type: "h2", id: "what-are-rsc", text: "What Are Server Components?" },
      {
        type: "paragraph",
        text: "Server Components run exclusively on the server and never ship their JavaScript to the browser. They can directly access databases, file systems, and private environment variables. Their output is a serialized component tree — not HTML, not JSON — that React on the client can merge seamlessly.",
      },
      { type: "h2", id: "the-boundary", text: "The Server/Client Boundary" },
      {
        type: "paragraph",
        text: "The `'use client'` directive marks the boundary. Everything above it in the tree runs on the server by default. Everything below it runs on the client. The key insight is that Server Components can import Client Components, but not vice versa.",
      },
      {
        type: "code",
        lang: "tsx",
        code: `// ServerPage.tsx (Server Component - no directive needed)\nimport { db } from "@/lib/db";\nimport { LikeButton } from "./LikeButton"; // Client Component\n\nexport default async function Page({ params }) {\n  const post = await db.post.findUnique({ where: { id: params.id } });\n\n  return (\n    <article>\n      <h1>{post.title}</h1>\n      <p>{post.content}</p>\n      {/* Pass serializable data down to client */}\n      <LikeButton postId={post.id} initialLikes={post.likes} />\n    </article>\n  );\n}`,
      },
      { type: "h2", id: "data-fetching", text: "Data Fetching Patterns" },
      {
        type: "list",
        items: [
          "Fetch data directly in Server Components — no useEffect, no loading state",
          "Colocate your queries next to the components that use them",
          "Use React's `cache()` to deduplicate fetch calls across the tree",
          "Stream large pages with `<Suspense>` boundaries for instant TTFB",
        ],
      },
      { type: "h2", id: "performance", text: "Real-World Performance Gains" },
      {
        type: "paragraph",
        text: "Migrating a large e-commerce product page to RSC reduced JavaScript bundle size by 48% and improved Largest Contentful Paint by 1.2 seconds. The biggest win is eliminating client-side data fetching waterfalls entirely.",
      },
      {
        type: "blockquote",
        text: "The shift to Server Components is as significant as the original move from class components to hooks. The teams that understand it earliest will have a decisive advantage.",
      },
    ],
    commentList: [
      {
        id: 1,
        author: "Minh Tuấn",
        initials: "MT",
        gradient: "from-violet-600 to-indigo-700",
        timeAgo: "20h ago",
        text: "The cache() deduplication trick is underrated. We eliminated an entire layer of React Query for server data.",
      },
      {
        id: 2,
        author: "Thu Hà",
        initials: "TH",
        gradient: "from-emerald-500 to-green-600",
        timeAgo: "14h ago",
        text: "Great explanation of the boundary concept. This is where most developers get confused when starting with RSC.",
      },
    ],
  },

  {
    id: 4,
    title: "The Future of AI in Software Development",
    author: "Phúc Nguyên",
    initials: "PN",
    role: "AI Research Engineer",
    timeAgo: "1d ago",
    publishDate: "April 3, 2026",
    readTime: "9 min",
    likes: 43,
    comments: 8,
    bookmarks: 19,
    gradient: "from-amber-500 to-orange-600",
    tags: ["AI", "LLM", "Developer Tools", "Productivity"],
    excerpt:
      "AI pair programming has moved from novelty to necessity. Here's an honest assessment of where it excels, where it fails, and what developers need to understand to stay ahead.",
    content: [
      {
        type: "paragraph",
        text: "Two years ago, AI coding assistants were impressive demos. Today they're integrated into every serious IDE, touching nearly every keystroke in high-productivity teams. But the hype has also created unrealistic expectations — and misunderstood what these tools actually do.",
      },
      { type: "h2", id: "current-state", text: "Current State of AI Tools" },
      {
        type: "paragraph",
        text: "Modern AI coding assistants operate across a spectrum: inline autocomplete (GitHub Copilot), agentic coding (Claude, GPT-4o in agent mode), code review automation, and test generation. Each has distinct strengths and failure modes.",
      },
      { type: "h2", id: "where-it-excels", text: "Where AI Genuinely Excels" },
      {
        type: "list",
        items: [
          "Boilerplate generation — CRUD routes, form validation, API clients",
          "Translating between languages (Python → TypeScript, etc.)",
          "Writing unit tests from existing function signatures",
          "Explaining unfamiliar codebases and legacy systems",
          "Regex, SQL, and shell script generation",
        ],
      },
      { type: "h2", id: "limitations", text: "Where It Still Fails" },
      {
        type: "blockquote",
        text: "AI writes code that looks right but isn't. The subtle bugs it introduces — off-by-one errors, incorrect null handling, wrong async patterns — are harder to catch precisely because the code looks plausible.",
      },
      {
        type: "paragraph",
        text: "Complex system design, security-sensitive code, and anything requiring deep domain knowledge remain firmly in human territory. The developers who will thrive are those who use AI for velocity while applying rigorous judgment to the output.",
      },
      {
        type: "h2",
        id: "developer-role",
        text: "The Developer's Evolving Role",
      },
      {
        type: "paragraph",
        text: "The job is shifting upstream: less time writing obvious implementation code, more time on architecture, requirements clarity, security review, and automated verification. Senior engineers who understand systems deeply will be more valuable, not less.",
      },
    ],
    commentList: [
      {
        id: 1,
        author: "Hoàng Nam",
        initials: "HN",
        gradient: "from-pink-500 to-rose-600",
        timeAgo: "22h ago",
        text: "The point about plausible-looking bugs is exactly right. Our team now requires AI-generated code to pass a stricter review checklist.",
      },
    ],
  },

  {
    id: 5,
    title: "Understanding Kubernetes Networking In Depth",
    author: "Thu Hà",
    initials: "TH",
    role: "Platform Infrastructure Lead",
    timeAgo: "2d ago",
    publishDate: "April 2, 2026",
    readTime: "15 min",
    likes: 31,
    comments: 6,
    bookmarks: 14,
    gradient: "from-emerald-500 to-green-600",
    tags: ["Kubernetes", "DevOps", "Networking", "Cloud"],
    excerpt:
      "Kubernetes networking confuses even experienced engineers. This guide cuts through the abstraction layers to explain exactly how packets flow through your cluster.",
    content: [
      {
        type: "paragraph",
        text: "Kubernetes networking is deceptively simple on the surface — every pod gets an IP, pods can talk to each other directly. But under the hood there are multiple overlapping layers: the CNI plugin, kube-proxy, CoreDNS, Services, Ingress, and Network Policies. Understanding each layer is essential for debugging and performance tuning.",
      },
      { type: "h2", id: "network-model", text: "The Kubernetes Network Model" },
      {
        type: "paragraph",
        text: "The core rule: every pod must be able to communicate with every other pod in the cluster without NAT. This flat network model is implemented by a Container Network Interface (CNI) plugin — Calico, Cilium, Flannel, or Weave — that programs the overlay network.",
      },
      { type: "h2", id: "services-dns", text: "Services and DNS Resolution" },
      {
        type: "paragraph",
        text: "When you create a Service, kube-proxy programs iptables (or eBPF with Cilium) rules on every node to route traffic to healthy pod endpoints. CoreDNS resolves service names like `my-service.my-namespace.svc.cluster.local` to ClusterIP addresses.",
      },
      {
        type: "code",
        lang: "yaml",
        code: `apiVersion: v1\nkind: Service\nmetadata:\n  name: api-service\nspec:\n  selector:\n    app: api\n  ports:\n    - port: 80\n      targetPort: 8080\n  type: ClusterIP`,
      },
      { type: "h2", id: "network-policies", text: "Network Policies" },
      {
        type: "paragraph",
        text: "By default, all pods can communicate freely. Network Policies act as a firewall at the pod level. A common pattern is a deny-all default policy with explicit allow rules for each required communication path.",
      },
      {
        type: "list",
        items: [
          "Default deny-all: block all ingress and egress by default",
          "Namespace selectors: allow traffic from specific namespaces only",
          "Pod selectors: scope policies to specific pod labels",
          "CIDR-based rules: control external traffic by IP range",
        ],
      },
      { type: "h2", id: "debugging", text: "Debugging Tips" },
      {
        type: "paragraph",
        text: "Use `kubectl exec` to run `curl` or `nslookup` from within a pod for connectivity testing. `kubectl describe networkpolicy` shows active rules. For deeper packet inspection, Cilium Hubble provides real-time flow visualization across the entire cluster.",
      },
    ],
    commentList: [
      {
        id: 1,
        author: "Đức Anh",
        initials: "ĐA",
        gradient: "from-blue-500 to-sky-600",
        timeAgo: "1d ago",
        text: "The Cilium Hubble tip is gold. Saved us hours of debugging a silent packet drop in our staging cluster.",
      },
      {
        id: 2,
        author: "Minh Tuấn",
        initials: "MT",
        gradient: "from-violet-600 to-indigo-700",
        timeAgo: "18h ago",
        text: "Finally a clear explanation of the CNI layer. Most articles skip straight to Ingress without explaining the foundations.",
      },
    ],
  },

  {
    id: 6,
    title: "Clean Architecture Patterns in TypeScript Projects",
    author: "Đức Anh",
    initials: "ĐA",
    role: "Principal Software Architect",
    timeAgo: "2d ago",
    publishDate: "April 2, 2026",
    readTime: "10 min",
    likes: 37,
    comments: 9,
    bookmarks: 21,
    gradient: "from-blue-500 to-sky-600",
    tags: ["TypeScript", "Architecture", "Clean Code", "Backend"],
    excerpt:
      "Clean Architecture gives your TypeScript project a structure that survives growth. Here's how to implement it pragmatically without drowning in abstraction.",
    content: [
      {
        type: "paragraph",
        text: "Clean Architecture, popularized by Robert C. Martin, organizes code into concentric dependency layers where inner layers never depend on outer layers. Applied thoughtfully to TypeScript, it produces codebases that are easy to test, extend, and refactor years later.",
      },
      { type: "h2", id: "layers", text: "The Four Layers" },
      {
        type: "list",
        items: [
          "Entities — core business objects and rules, zero dependencies",
          "Use Cases — application-specific business logic, depends only on Entities",
          "Interface Adapters — controllers, presenters, gateways (translate between use cases and I/O)",
          "Frameworks & Drivers — Express, databases, ORMs, external APIs",
        ],
      },
      { type: "h2", id: "domain", text: "The Domain Layer in TypeScript" },
      {
        type: "paragraph",
        text: "Domain entities are plain TypeScript classes or interfaces with no imports from frameworks. Business invariants are enforced in the constructor — invalid state is impossible to represent.",
      },
      {
        type: "code",
        lang: "typescript",
        code: `// entities/Post.ts\nexport class Post {\n  private constructor(\n    public readonly id: string,\n    public readonly title: string,\n    public readonly content: string,\n  ) {}\n\n  static create(title: string, content: string): Post {\n    if (!title.trim()) throw new Error("Title cannot be empty");\n    if (content.length < 10) throw new Error("Content too short");\n    return new Post(crypto.randomUUID(), title, content);\n  }\n}`,
      },
      {
        type: "h2",
        id: "use-cases",
        text: "Use Cases and Dependency Inversion",
      },
      {
        type: "paragraph",
        text: "Use cases depend on repository interfaces (abstractions), not concrete implementations. The actual database class is injected at runtime via a DI container — making the use case trivially unit-testable with a mock repository.",
      },
      {
        type: "code",
        lang: "typescript",
        code: `// use-cases/CreatePost.ts\ninterface PostRepository {\n  save(post: Post): Promise<void>;\n}\n\nexport class CreatePostUseCase {\n  constructor(private readonly repo: PostRepository) {}\n\n  async execute(title: string, content: string): Promise<Post> {\n    const post = Post.create(title, content);\n    await this.repo.save(post);\n    return post;\n  }\n}`,
      },
      { type: "h2", id: "pragmatic", text: "Staying Pragmatic" },
      {
        type: "blockquote",
        text: "The goal of Clean Architecture is not architectural purity — it's deferring decisions. Don't over-abstract on day one. Add layers only when the pain of not having them is real.",
      },
      {
        type: "paragraph",
        text: "For most projects, start with just Entities and Use Cases, with a simple repository pattern. Add Interface Adapters only when you need to support multiple delivery mechanisms (REST + CLI + GraphQL) or swap infrastructure (Postgres → MongoDB).",
      },
    ],
    commentList: [
      {
        id: 1,
        author: "Lan Anh",
        initials: "LA",
        gradient: "from-teal-500 to-cyan-600",
        timeAgo: "1d ago",
        text: "The 'staying pragmatic' section is what separates good architecture articles from bad ones. Too many tutorials push full hexagonal architecture on a TODO app.",
      },
      {
        id: 2,
        author: "Phúc Nguyên",
        initials: "PN",
        gradient: "from-amber-500 to-orange-600",
        timeAgo: "20h ago",
        text: "The Post.create() factory pattern for enforcing invariants is exactly the technique we use. Works beautifully with TypeScript's private constructor.",
      },
    ],
  },
];
