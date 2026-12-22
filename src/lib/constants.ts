export const INTERESTS = [
  "Technology", "Design", "Business", "Startups", "Finance", "Marketing", "Education", "Science",
  "Health", "Writing", "Music", "Film & TV", "Photography", "Art", "Gaming", "Sports",
  "Travel", "Food", "Fashion", "Climate", "Politics", "Careers", "Engineering", "Data & AI",
  "Entrepreneurship", "Social impact", "Books", "Wellness",
] as const;

export const ACCOUNT_TYPES = [
  { value: "personal", label: "Personal", description: "For everyday users, students, professionals and enthusiasts." },
  { value: "creator", label: "Creator", description: "For influencers, writers, artists, educators, musicians and makers." },
  { value: "organisation", label: "Organisation", description: "For businesses, institutions, communities and organisations." },
] as const;

export const CREATOR_CATEGORIES = ["Writer", "Artist", "Educator", "Musician", "Photographer", "Video creator", "Podcaster", "Designer", "Developer", "Influencer", "Other"];
export const ORG_INDUSTRIES = ["Technology", "Education", "Healthcare", "Finance", "Non-profit", "Media", "Retail", "Manufacturing", "Government", "Agriculture", "Energy", "Other"];
export const ORG_SIZES = ["1-10", "11-50", "51-200", "201-1000", "1000+"];

export const POST_KINDS = [
  { value: "text", label: "Post" },
  { value: "image", label: "Photos" },
  { value: "video", label: "Video" },
  { value: "link", label: "Link" },
  { value: "poll", label: "Poll" },
  { value: "question", label: "Question" },
  { value: "article", label: "Article" },
  { value: "announcement", label: "Announcement" },
] as const;

export const REACTIONS = [
  { kind: "like", emoji: "👍", label: "Like" },
  { kind: "love", emoji: "❤️", label: "Love" },
  { kind: "celebrate", emoji: "🎉", label: "Celebrate" },
  { kind: "insightful", emoji: "💡", label: "Insightful" },
  { kind: "laugh", emoji: "😂", label: "Funny" },
] as const;

export const STORY_EMOJIS = ["❤️", "🔥", "👏", "😂", "😮", "😢"];
export const MESSAGE_EMOJIS = ["👍", "❤️", "😂", "😮", "🙏", "🎉"];

export const OPPORTUNITY_KINDS = [
  { value: "job", label: "Job" },
  { value: "internship", label: "Internship" },
  { value: "freelance", label: "Freelance" },
  { value: "collaboration", label: "Collaboration" },
  { value: "volunteer", label: "Volunteer" },
] as const;

export const COMMUNITY_CATEGORIES = ["Profession", "Industry", "Interest", "Location", "Learning", "Creative", "Support", "Other"];

export const REPORT_REASONS = [
  { value: "spam", label: "Spam or misleading" },
  { value: "harassment", label: "Harassment or bullying" },
  { value: "hate", label: "Hate speech" },
  { value: "violence", label: "Violence or threats" },
  { value: "nudity", label: "Nudity or sexual content" },
  { value: "misinformation", label: "False information" },
  { value: "scam", label: "Scam or fraud" },
  { value: "other", label: "Something else" },
] as const;

export const NAV_ITEMS = [
  { href: "/", label: "Home", icon: "home" },
  { href: "/explore", label: "Explore", icon: "compass" },
  { href: "/connections", label: "Connections", icon: "users" },
  { href: "/communities", label: "Communities", icon: "layers" },
  { href: "/messages", label: "Messages", icon: "message" },
  { href: "/notifications", label: "Notifications", icon: "bell" },
  { href: "/saved", label: "Saved posts", icon: "bookmark" },
  { href: "/events", label: "Events", icon: "calendar" },
  { href: "/live", label: "Live Sessions", icon: "video" },
  { href: "/crossconnect", label: "CrossConnect", icon: "network" },
  { href: "/videos", label: "Videos", icon: "play" },
  { href: "/jobs", label: "Jobs & opportunities", icon: "briefcase" },
  { href: "/creator-studio", label: "Creator Studio", icon: "chart" },
  { href: "/profile", label: "Profile", icon: "user" },
  { href: "/plans", label: "Plans & billing", icon: "crown" },
  { href: "/settings", label: "Settings", icon: "settings" },
] as const;

export const MAX_IMAGES = 10;
export const MAX_VIDEO_MB = 50;
export const MAX_IMAGE_MB = 10;
