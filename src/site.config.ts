export const siteConfig = {
  name: "Shouryan Nikam",
  tagline: "Software engineer & photographer.",
  description: "Software engineer & photographer.",
  email: {
    user: "hello",
    domain: "shouryannikam.com"
  },
  links: {
    github: "https://www.github.com/shouryan01",
    linkedin: "https://www.linkedin.com/in/shouryannikam",
    photos: "https://photos.shouryannikam.com/"
  },
  portrait: "",
  home: {
    intro: "",
    projectsLimit: 3,
    writingLimit: 4
  },
  projects: { intro: "" },
  writing: {
    intro: "",
    currentYear: new Date().getUTCFullYear()
  },
  about: {
    bio: "",
    now: "",
    photographyNote: ""
  }
} as const;
