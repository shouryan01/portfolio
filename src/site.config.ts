export const siteConfig = {
  name: "Shouryan Nikam",
  tagline: "Software engineer & photographer.",
  description: "Software engineer & photographer.",
  email: {
    user: "shouryan.nikam1",
    domain: "gmail.com"
  },
  links: {
    github: "https://www.github.com/shouryan01",
    linkedin: "https://www.linkedin.com/in/shouryannikam",
    photos: "https://photos.shouryannikam.com/",
    books: "https://app.thestorygraph.com/profile/shouryannikam",
    movies: "https://letterboxd.com/shouryannikam/films/",
    games: "https://backloggd.com/u/shouryannikam/games/",
    shows: "https://serializd.com/user/shouryannikam/shows"
  },
  portrait: "/portrait.webp",
  home: {
    intro: "Building fast, minimal software and local-first tools.",
    featuredProjects: ["kiku", "fin", "dhyana"],
    projectsLimit: 3,
    writingLimit: 4
  },
  projects: { intro: "" },
  writing: {
    intro: "",
    currentYear: new Date().getUTCFullYear()
  },
  about: {
    bio: "I'm a software engineer who likes building fast, minimal tools—mostly around open-source software, local-first apps, and on-device ML.",
    now: "Right now I'm working on Kiku, Fin, Dhyāna, and Omnilog.",
    photographyNote: "I share photos and camera EXIF notes at"
  }
} as const;
