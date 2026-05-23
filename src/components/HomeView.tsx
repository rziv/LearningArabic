import { BookOpenCheck, Headphones, ImagePlus, Keyboard, Library, Sparkles } from "lucide-react";

type HomeViewProps = {
  onAddFromPicture: () => void;
  onAddManual: () => void;
  onManageWords: () => void;
  onListenStories: () => void;
  onCreateStory: () => void;
};

const menuItems = [
  {
    key: "picture",
    title: "Add words from picture",
    detail: "Upload a vocabulary photo and approve extracted words.",
    icon: ImagePlus,
  },
  {
    key: "manual",
    title: "Add words 1 by 1",
    detail: "Enter Hebrew meaning and Arabic in Hebrew letters, then validate.",
    icon: Keyboard,
  },
  {
    key: "manage",
    title: "Manage existing words",
    detail: "Search, review, and delete persisted approved words.",
    icon: Library,
  },
  {
    key: "stories",
    title: "Listen to existing stories",
    detail: "Replay stories that were already created.",
    icon: Headphones,
  },
  {
    key: "create",
    title: "Create a new story",
    detail: "Choose approved words and generate a new story.",
    icon: Sparkles,
  },
];

export function HomeView({
  onAddFromPicture,
  onAddManual,
  onManageWords,
  onListenStories,
  onCreateStory,
}: HomeViewProps) {
  const actions = {
    picture: onAddFromPicture,
    manual: onAddManual,
    manage: onManageWords,
    stories: onListenStories,
    create: onCreateStory,
  };

  return (
    <section className="home-view">
      <div className="section-title">
        <BookOpenCheck size={24} />
        <div>
          <p>Choose what you want to do now.</p>
          <h2>Home</h2>
        </div>
      </div>

      <div className="home-menu">
        {menuItems.map((item) => {
          const Icon = item.icon;
          return (
            <button key={item.key} type="button" onClick={actions[item.key as keyof typeof actions]}>
              <Icon size={22} />
              <span>{item.title}</span>
              <small>{item.detail}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
