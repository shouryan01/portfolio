export const siteConfig = {
  name: "Shouryan Nikam",
  tagline: "Software Engineer & Tinkerer.",
  description: "Software Engineer & Tinkerer.",
  email: {
    user: "shouryan.nikam1",
    domain: "gmail.com"
  },
  links: {
    github: "https://www.github.com/shouryan01",
    linkedin: "https://www.linkedin.com/in/shouryannikam",
    photos: "https://photos.shouryannikam.com/",
    instagram: "http://instagram.com/shouryannikam",
    achriom: "https://www.achriom.com/shouryannikam"
  },
  portrait: "/portrait.webp",
  home: {
    intro: "I like to build fast & minimal software",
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
    bio: "I'm a Software Engineer who likes to play with the latest shiniest thing that's trending. I prefer things that are fast, free, OSS and run locally. Trying to post more and build in public now."
  }
} as const;
