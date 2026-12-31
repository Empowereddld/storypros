import { useState, type ReactNode } from "react";
import { Link } from "@tanstack/react-router";
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  BookOpen,
  CalendarDays,
  Check,
  CircleCheck,
  Clock,
  Ear,
  Globe,
  Hand,
  Heart,
  LayoutGrid,
  MapPin,
  Menu,
  MessageCircle,
  Play,
  Plus,
  Search,
  TriangleAlert,
  UserRound,
  Users,
  X,
} from "lucide-react";
import {
  COMMUNITY,
  EXPERTISE,
  FAQS,
  FREE_FEATURES,
  HERO,
  MEMBERSHIP_FEATURES,
  PARENT_PROBLEM,
  PRICE,
  SKILLS,
  STORY_TITLE,
  WAITLIST_URL,
} from "@/data/landingContent";
import wordmark from "@/assets/landing/wordmark.webp";
import comprehension from "@/assets/landing/dan-daria-comprehension.webp";
import afterSchool from "@/assets/landing/daria-and-dad.webp";
import circle from "@/assets/landing/community-circle.webp";
import learningIcons from "@/assets/landing/learning-icons.svg";
import thinking from "@/assets/dan-daria-thinking.webp";
import highFive from "@/assets/dan-daria-highfive.webp";
import { LandingStoryPreview } from "./LandingStoryPreview";
import styles from "./LandingPage.module.css";

const navigation = [
  { href: "#why-stories", label: "Why stories?" },
  { href: "#how-it-works", label: "How it works" },
  { href: "#community", label: "Community" },
  { href: "#membership", label: "Membership" },
  { href: "#faq", label: "FAQ" },
];

function Header() {
  const links = navigation.map(({ href, label }) => (
    <a
      key={href}
      href={href}
      onClick={(event) => event.currentTarget.closest("details")?.removeAttribute("open")}
    >
      {label}
    </a>
  ));
  return (
    <header className={styles.header}>
      <img className={styles.logo} src={wordmark} alt="Story Pros" width={384} height={138} />
      <nav aria-label="Main menu">{links}</nav>
      <Link to="/login" className={styles.login}>
        <UserRound aria-hidden="true" /> Log in
      </Link>
      {/* A visitor may already have toggled the native open attribute before hydration. */}
      <details
        className={styles.mobileNav}
        suppressHydrationWarning
        onBlur={(event) => {
          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
        }}
        onKeyDown={(event) => {
          if (event.key === "Escape") {
            event.currentTarget.open = false;
            event.currentTarget.querySelector("summary")?.focus();
          }
        }}
      >
        <summary className={styles.menu} aria-label="Menu">
          <Menu aria-hidden="true" />
          <X aria-hidden="true" />
        </summary>
        <nav aria-label="Main menu">{links}</nav>
      </details>
    </header>
  );
}

function FreeStory({ className = "" }: { className?: string }) {
  return (
    <Link to="/signup" className={styles.action + " " + className}>
      {HERO.action} <ArrowRight aria-hidden="true" />
    </Link>
  );
}

function FreeStoryOffer() {
  return (
    <p>
      Includes <strong>{STORY_TITLE}</strong> and all its activities. No card needed.
    </p>
  );
}

function Wave({ fill = "band" }: { fill?: "band" | "canvas" | "crest" }) {
  return (
    <svg
      className={styles.wave}
      data-fill={fill}
      viewBox="0 0 1200 54"
      preserveAspectRatio="none"
      aria-hidden="true"
    >
      <path d="M0 43C260-10 389 4 629 29S1017 62 1200 17V54H0Z" fill="currentColor" />
    </svg>
  );
}

function Introduction() {
  return (
    <div className={styles.intro}>
      <div className={styles.wrap}>
        <Header />
        <section className={styles.hero} aria-labelledby="landing-heading">
          <div className={styles.heroCopy}>
            <p className={styles.eyebrow}>
              <BookOpen aria-hidden="true" />
              {HERO.eyebrow}
            </p>
            <h1 id="landing-heading">
              {HERO.heading}{" "}
              <span>
                interactive{" "}
                <em>
                  stories
                  <svg aria-hidden="true" viewBox="0 0 196 14" preserveAspectRatio="none">
                    <path
                      d="M2 9C52 0 139 -3 193 6Q198 8 192 10C126 5 57 9 5 14Q-1 14 2 9Z"
                      fill="currentColor"
                    />
                  </svg>
                </em>
              </span>
            </h1>
          </div>
          <div className={styles.offer}>
            <FreeStory className={styles.goldButton} />
            <FreeStoryOffer />
          </div>
          <div className={styles.heroPreview}>
            <div className={styles.heroArt}>
              <img
                src={comprehension}
                width={1536}
                height={1024}
                alt="Dan and Daria explore a comprehension question from Dan and the Paper Cut on a tablet."
                fetchPriority="high"
              />
              <svg viewBox="0 0 76 72" aria-hidden="true">
                <path
                  d="M10 35Q10 30 11 12M27 40Q32 25 42 14M40 55Q54 47 68 46"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="6"
                  strokeLinecap="round"
                />
              </svg>
            </div>
            <a className={styles.seeHow} href="#how-it-works">
              <span>
                <Play aria-hidden="true" fill="currentColor" />
              </span>
              {HERO.preview} <ArrowDown aria-hidden="true" />
            </a>
          </div>
        </section>
        <p className={styles.credit}>
          <span>
            Created by <strong>Empowered DLD</strong>
          </span>{" "}
          with input from speech-language pathologists, educators, researchers and families.
        </p>
      </div>
      <Wave />
    </div>
  );
}

function AfterSchool() {
  return (
    <section className={styles.parent} aria-labelledby="parent-heading">
      <div className={styles.wrap}>
        <h2 id="parent-heading">
          {PARENT_PROBLEM.heading} <span>{PARENT_PROBLEM.highlight}</span>
        </h2>
        <div className={styles.portrait}>
          <img
            src={afterSchool}
            width={980}
            height={784}
            alt="Still wearing her school backpack, Daria tells her dad about her day. He kneels down to listen."
          />
          <Heart aria-hidden="true" />
        </div>
        <div className={styles.parentText}>
          <p>{PARENT_PROBLEM.challenge}</p>
          <p>
            <strong>Story Pros</strong> {PARENT_PROBLEM.support}
          </p>
        </div>
      </div>
    </section>
  );
}

const elements = [
  { label: "Character", Icon: UserRound, tone: "blue" },
  { label: "Place", Icon: MapPin, tone: "green" },
  { label: "Problem", Icon: TriangleAlert, tone: "red" },
  { label: "Feeling", Icon: Heart, tone: "pink" },
  { label: "Action", Icon: Hand, tone: "gold" },
  { label: "Result", Icon: CircleCheck, tone: "teal" },
];

function WhyStories() {
  return (
    <section id="why-stories" className={styles.why} aria-labelledby="why-heading">
      <div className={styles.wrap}>
        <div>
          <h2 id="why-heading">Why stories?</h2>
          <p>
            When children know the elements needed to tell a <strong>complete story</strong>, they
            can put more brain power into thinking of specific words and producing complex
            sentences.
          </p>
          <p>
            That same story framework also supports <strong>story comprehension</strong>, giving
            kids a clear way to organize and make sense of what they hear or read.
          </p>
        </div>
        <figure className={styles.equation} aria-label="The Story Pros equation">
          <figcaption>Think of it like a math formula</figcaption>
          <div>
            <ul>
              {elements.map(({ label, Icon, tone }) => (
                <li key={tone}>
                  <span data-tone={tone}>
                    <Icon aria-hidden="true" />
                  </span>
                  {label}
                </li>
              ))}
            </ul>
            <p>
              <strong>A Complete Story</strong>
            </p>
          </div>
        </figure>
      </div>
    </section>
  );
}

function SkillExample({ text, highlights }: { text: string; highlights?: string[] }) {
  if (!highlights) return text;
  return text
    .split(/(\b\w+\b)/)
    .map((word, index) => (highlights.includes(word) ? <strong key={index}>{word}</strong> : word));
}

function Skills() {
  const [examples, setExamples] = useState(false);
  return (
    <section className={styles.skills} id="what-they-learn" aria-labelledby="skills-heading">
      <div className={styles.wrap}>
        <div className={styles.skillsHeader}>
          <div>
            <h2 id="skills-heading">What children practise</h2>
            <p aria-live="polite">
              {examples
                ? "Examples inspired by " + STORY_TITLE + "."
                : "Language skills woven into every story."}
            </p>
          </div>
          <button
            type="button"
            className={styles.examples}
            aria-controls="skills-list"
            onClick={() => setExamples(!examples)}
          >
            {examples ? (
              <>
                <ArrowRight aria-hidden="true" className={styles.reverse} /> Back to skills
              </>
            ) : (
              <>
                <BookOpen aria-hidden="true" /> See examples
              </>
            )}
          </button>
        </div>
        <ul id="skills-list" className={styles.skillsList}>
          {SKILLS.map(({ icon, skill, detail, example, highlights }) => (
            <li key={icon}>
              <span>
                <svg viewBox="0 0 80 80" aria-hidden="true">
                  <use href={learningIcons + "#" + icon} />
                </svg>
              </span>
              <div>
                <h3>{skill}</h3>
                <p>{examples ? <SkillExample text={example} highlights={highlights} /> : detail}</p>
              </div>
            </li>
          ))}
        </ul>
        <div className={styles.offer}>
          <FreeStory />
          <FreeStoryOffer />
        </div>
      </div>
    </section>
  );
}

const circleDetails = [
  { Icon: CalendarDays, label: "Monthly" },
  { Icon: Clock, label: "About 1 hour" },
  { Icon: Globe, label: "Rotating times" },
  { Icon: Users, label: "Parents welcome" },
];

function CommunityCircle() {
  return (
    <section className={styles.community} id="community" aria-labelledby="community-heading">
      <div className={styles.wrap}>
        <div className={styles.circleHeading}>
          <p className={styles.eyebrow}>
            <Heart aria-hidden="true" />
            {COMMUNITY.eyebrow}
          </p>
          <h2 id="community-heading">
            More than an app.
            <br />
            <span>
              A <em>community</em> too.
            </span>
          </h2>
        </div>
        <div className={styles.circlePhoto}>
          <img
            src={circle}
            loading="lazy"
            width={1402}
            height={1122}
            alt="A child waves to a group of children on a video call. A yellow paper plane rests on the table."
          />
        </div>
        <div className={styles.circleText}>
          <h3>{COMMUNITY.title}</h3>
          <p>{COMMUNITY.body}</p>
          <p>{COMMUNITY.close}</p>
        </div>
        <div className={styles.circleDetails}>
          <ul>
            {circleDetails.map(({ Icon, label }) => (
              <li key={label}>
                <Icon aria-hidden="true" />
                {label}
              </li>
            ))}
          </ul>
          <p>{COMMUNITY.note}</p>
        </div>
        <a href="#membership" className={styles.action}>
          {COMMUNITY.cta} <ArrowRight aria-hidden="true" />
        </a>
      </div>
      <Wave fill="canvas" />
    </section>
  );
}

const signs = [
  {
    Icon: MessageCircle,
    text: (
      <>
        Have lots to say but find it hard to <strong>organize their words and ideas</strong>
      </>
    ),
  },
  {
    Icon: Ear,
    text: (
      <>
        Find it difficult to <strong>understand or remember</strong> spoken information
      </>
    ),
  },
  {
    Icon: BookOpen,
    text: (
      <>
        Have trouble <strong>retelling stories</strong> or explaining what happened
      </>
    ),
  },
  {
    Icon: Clock,
    text: (
      <>
        Need <strong>extra time</strong> to process questions and respond
      </>
    ),
  },
  {
    Icon: Search,
    text: (
      <>
        Have difficulty <strong>finding the words</strong> they want
      </>
    ),
  },
  {
    Icon: LayoutGrid,
    text: (
      <>
        Do better with <strong>visuals, repetition, models,</strong> and{" "}
        <strong>clear choices</strong>
      </>
    ),
  },
];

function GoodFit() {
  return (
    <section className={styles.fit} id="designed-for" aria-labelledby="fit-heading">
      <div className={styles.wrap}>
        <h2 id="fit-heading">
          Could Story Pros be a<br />
          <span>
            <em>good fit</em> for your child?
          </span>
        </h2>
        <div className={styles.signs}>
          <h3>Story Pros may be helpful for children who…</h3>
          <ul>
            {signs.map(({ Icon, text }, index) => (
              <li key={index}>
                <span>
                  <Icon aria-hidden="true" />
                </span>
                <p>{text}</p>
              </li>
            ))}
          </ul>
        </div>
        <p className={styles.fitNote}>
          We created Story Pros with children who have{" "}
          <strong>Developmental Language Disorder (DLD)</strong> in mind. The same supports may also
          help children with related language needs.
        </p>
        <div className={styles.thinking} aria-hidden="true">
          <img loading="lazy" src={thinking} alt="" width={719} height={1100} />
          <svg viewBox="0 0 94 90" fill="none">
            <path
              d="M12 39C9 18 26 6 43 5c19-2 40 8 41 27 1 16-13 30-34 31l-15 9 1-11C24 59 14 52 12 39Z"
              fill="white"
              stroke="#b997ea"
              strokeWidth="3.3"
              strokeLinejoin="round"
            />
            <path d="M48 49C21 34 36 15 48 28 61 15 76 33 48 49Z" fill="#ffc22b" />
          </svg>
        </div>
      </div>
      <Wave />
    </section>
  );
}

function Expertise() {
  return (
    <section className={styles.expertise} aria-labelledby="expertise-heading">
      <div className={styles.wrap}>
        <h2 id="expertise-heading">
          Built around how{" "}
          <span>
            children learn <em>language</em>
          </span>
        </h2>
        <p>
          <strong>Empowered DLD</strong> developed Story Pros with input from speech-language
          pathologists, educators, researchers, and families.
        </p>
        <ul>
          {EXPERTISE.map(({ icon, title, detail }) => (
            <li key={icon}>
              <svg viewBox="0 0 104 94" aria-hidden="true">
                <use href={learningIcons + "#" + icon} />
              </svg>
              <div>
                <h3>{title}</h3>
                <p>{detail}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}

function Plan({ paid = false, children }: { paid?: boolean; children: ReactNode }) {
  const features = paid ? MEMBERSHIP_FEATURES : FREE_FEATURES;
  return (
    <article className={styles.plan} data-paid={paid}>
      <div className={styles.planHeader}>
        <div>
          <h3>{paid ? "Full membership" : "Free play"}</h3>
          <span>{paid ? "Coming soon" : "Available now"}</span>
        </div>
        <div>
          <p>
            {paid ? (
              <>
                {PRICE}
                <small> / month</small>
              </>
            ) : (
              "$0"
            )}
          </p>
          {paid && <small>Cancel anytime</small>}
        </div>
      </div>
      <ul>
        {features.map(({ title, detail }) => (
          <li key={title}>
            <Check aria-hidden="true" />
            <div>
              <strong>{title}</strong>
              <p>{detail}</p>
            </div>
          </li>
        ))}
      </ul>
      <div className={styles.planLinks}>{children}</div>
    </article>
  );
}

function Membership() {
  return (
    <section id="membership" className={styles.pricing} aria-labelledby="membership-heading">
      <div className={styles.wrap}>
        <p className={styles.eyebrow}>Membership</p>
        <h2 id="membership-heading">
          Start free.{" "}
          <span>
            Join when you’re <em>ready.</em>
          </span>
        </h2>
        <div className={styles.plans}>
          <Plan>
            <Link to="/signup" className={styles.action}>
              Start the Free Story <ArrowRight aria-hidden="true" />
            </Link>
            <Link className={styles.playground} to="/playground">
              Try the Playground
            </Link>
          </Plan>
          <Plan paid>
            <a
              className={styles.action}
              href={WAITLIST_URL}
              target="_blank"
              rel="noopener noreferrer"
            >
              Join the Waitlist <ArrowRight aria-hidden="true" />
            </a>
            <small>Get an email when membership opens.</small>
          </Plan>
        </div>
      </div>
      <Wave />
    </section>
  );
}

function Questions() {
  return (
    <section id="faq" className={styles.faq} aria-labelledby="faq-heading">
      <div className={styles.wrap}>
        <div>
          <h2 id="faq-heading">
            Frequently asked <span>questions</span>
          </h2>
          <div className={styles.flight} aria-hidden="true" />
        </div>
        <div className={styles.answers}>
          {FAQS.map(({ q, a }, index) => (
            <details key={q} open={index === 0}>
              <summary>
                {q}
                <Plus aria-hidden="true" />
              </summary>
              <p>{a}</p>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

function Invitation() {
  return (
    <section className={styles.invite} aria-labelledby="closing-heading">
      <Wave fill="crest" />
      <div className={styles.wrap}>
        <div className={styles.invitation}>
          <p className={styles.eyebrow}>Ready to explore?</p>
          <h2 id="closing-heading">
            See if Story Pros feels <em>right</em> for your child.
          </h2>
          <p>
            A free account includes <strong>{STORY_TITLE}</strong> and all its activities.
          </p>
          <FreeStory className={styles.goldButton} />
        </div>
        <div className={styles.highFive}>
          <img
            loading="lazy"
            width={998}
            height={1100}
            src={highFive}
            alt="Dan and Daria give each other a high five."
          />
          <svg viewBox="0 0 450 326" aria-hidden="true">
            <path
              d="m207 33-9-13m25 8 1-20m16 26 11-13"
              fill="none"
              stroke="currentColor"
              strokeWidth="5"
              strokeLinecap="round"
            />
            <path
              fill="currentColor"
              d="M4 129q2 17 19 19-17 2-19 19-2-17-19-19 17-2 19-19M436 30q2 13 15 15-13 2-15 15-2-13-15-15 13-2 15-15"
            />
            <path
              fill="#d5b4ff"
              d="M28 106q1 7 8 8-7 1-8 8-1-7-8-8 7-1 8-8M442 206q1 9 10 10-9 1-10 10-1-9-10-10 9-1 10-10"
            />
          </svg>
        </div>
      </div>
      <Wave fill="canvas" />
    </section>
  );
}

function Footer() {
  return (
    <footer className={styles.footer}>
      <div className={styles.wrap}>
        <div className={styles.footerBrand}>
          <img
            className={styles.logo}
            src={wordmark}
            alt="Story Pros"
            width={384}
            height={138}
            loading="lazy"
          />
          <p>Story-based language learning for ages 5–12.</p>
          <p>
            By <strong>Empowered DLD</strong>
          </p>
        </div>
        <nav aria-label="Quick links">
          <h3>Quick links</h3>
          {navigation.slice(1).map((item) => (
            <a key={item.href} href={item.href}>
              {item.label}
            </a>
          ))}
        </nav>
        <nav aria-label="Legal">
          <h3>Legal</h3>
          <Link to="/privacy">Privacy Policy</Link>
          <Link to="/terms">Terms of Service</Link>
        </nav>
        <div className={styles.bottom}>
          <p>© {new Date().getFullYear()} Empowered DLD · Story Pros. All rights reserved.</p>
          <a href="#top" aria-label="Back to the top">
            <ArrowUp aria-hidden="true" />
          </a>
        </div>
      </div>
    </footer>
  );
}

export function LandingPage() {
  return (
    <div className={styles.page} id="top">
      <main>
        <Introduction />
        <AfterSchool />
        <WhyStories />
        <LandingStoryPreview />
        <Skills />
        <CommunityCircle />
        <GoodFit />
        <Expertise />
        <Membership />
        <Questions />
        <Invitation />
      </main>
      <Footer />
    </div>
  );
}
