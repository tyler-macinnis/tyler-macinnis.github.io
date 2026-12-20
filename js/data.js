/* ============================================================
   ✏️  EDIT THIS FILE TO UPDATE THE WEBSITE
   ------------------------------------------------------------
   Everything visible on the site — hero, about, experience,
   projects, skills, education, contact, and even the terminal
   responses — is generated from the SITE_DATA object below.

   Just edit the text and refresh the page. No other file
   needs to change for content updates.
   ============================================================ */

const SITE_DATA = {
    /* ---------- Identity (hero + nav + meta) ---------- */
    name: "Tyler MacInnis",
    email: "thmac2017@gmail.com",

    // GitHub username — used to pull live repos + activity onto the page.
    githubUsername: "tyler-macinnis",

    // One plain line under the typewriter: says what you do even while it is mid-phrase.
    tagline:
        "Embedded software at Atlas Copco (BeaconMedaes) since 2023. On my own time I take software apart and build AI tools that run locally.",

    // Phrases the hero typewriter shows: one round through them, then it rests on the first.
    typewriterPhrases: [
        "Embedded Software Engineer",
        "Reverse Engineering Enthusiast",
        "AI & ML Explorer",
        "Firmware Tinkerer",
        "C/C++ Developer",
    ],

    /* ---------- Social links (hero icons + contact card) ----------
       Hero icons exist for GitHub, LinkedIn, Instagram; other labels show as text. */
    socials: [
        { label: "GitHub", url: "https://github.com/tyler-macinnis" },
        { label: "LinkedIn", url: "https://www.linkedin.com/in/tyler-macinnis-compsci/" },
        { label: "Instagram", url: "https://www.instagram.com/tyler_macinnis1/" },
    ],

    /* ---------- About ---------- */
    about: {
        photo: "images/profile.jpg",
        // Each string is one paragraph. Basic inline HTML like
        // <strong> is allowed here.
        paragraphs: [
            `I joined Atlas Copco (BeaconMedaes) as an intern in 2022, writing unit-test and
       validation procedures for legacy and new embedded systems, and went full time in January
       2023. Today I maintain our testing, documentation and release procedures, the automation
       behind them, and our internal applications. In October 2026 I was named Employee of the Month.`,
            `My first program was a Windows batch file, and I still keep the 80 worth keeping on
       GitHub. These days my curiosity lives at the low level, in <strong>reverse engineering</strong>
       and in <strong>AI</strong> that runs on my own machine, like Manual Assistant, which
       answers questions from technical documents and cites the page. If it runs on bare metal or thinks
       for itself, I want to understand how.`,
        ],
        // The "code style" fact list under the about text.
        facts: [
            { key: "role", value: '"Embedded Software Engineer"' },
            { key: "employer", value: '"Atlas Copco (BeaconMedaes)"' },
            { key: "interests", value: '["reverse engineering", "AI/ML", "firmware"]' },
            { key: "education", value: '"B.S. Computer Science, Clemson, 2022"' },
        ],
    },

    /* ---------- Experience (newest first) ---------- */
    experience: [
        {
            title: "Embedded Software Engineer",
            org: "Atlas Copco (BeaconMedaes)",
            date: "January 2023 — Present",
            bullets: [
                "Recognized as Employee of the Month in October 2026",
                "Maintain proper testing, documentation, and release procedures and automation",
                "Maintain internal software applications",
                "Keep development strategies up to date",
            ],
        },
        {
            title: "Embedded Systems Intern",
            org: "Atlas Copco (BeaconMedaes)",
            date: "June 2022 — August 2022",
            bullets: [
                "Developed versatile unit testing and software validation procedures that can be used for a wide range of embedded systems, both legacy and future",
                "Improved legacy code performance while ensuring functionality was preserved",
                "Created detailed documentation on implementing best practices for software testing procedures",
            ],
        },
        {
            title: "Loader/Unloader",
            org: "DHL Supply Chain",
            date: "June 2021 — August 2021",
            bullets: [
                "Unloaded product deliveries",
                "Maintained cleanliness of the warehouse",
                "Assessed inventory accuracy",
            ],
        },
        {
            title: "Assistant Geodetic Technician",
            org: "SCDOT York Maintenance",
            date: "May 2019 — August 2019",
            bullets: [
                "Created and improved multiple complex spreadsheets with adaptability and user-friendliness as key design elements",
                "Designed a future-ready Excel Spreadsheet for assessing work crew progress",
                "Improved systems for tracking PPE and maintaining current Safety Data Sheets",
                "Assisted in Driveway Inspections throughout York County",
            ],
        },
        {
            title: "Cashier and Personal Shopper",
            org: "Harris Teeter Grocery Store",
            date: "November 2018 — January 2019",
            bullets: [
                "Handled monetary transactions with accuracy and proficiency",
                "Provided world-class customer service by answering questions and assisting customers",
                "Used situational awareness and grocery store knowledge to find product substitutions when appropriate",
                "Developed skills and techniques in maintaining optimism and tactfulness regardless of the situation",
            ],
        },
    ],

    /* ---------- Projects ---------- */
    projects: [
        {
            title: "Manual Assistant",
            tags: "Python · llama.cpp · FastAPI · RAG",
            icon: "chip",
            description:
                "Ask questions about technical PDFs like datasheets, errata sheets, and manuals, and get answers only from those documents, with the document and page cited, or a plain \"I couldn't find that\" when they don't cover it. Hybrid keyword and embedding search feeds a local model served by llama.cpp, so no document text leaves the machine, and every citation is checked against what was actually retrieved. Models were picked by a 43-question eval on STM32 test documents, split into tuning and held-out sets, with the held-out results reported as they are. On Windows it installs without admin rights and updates itself from GitHub releases.",
            link: {
                label: "tyler-macinnis/manual-assistant",
                url: "https://github.com/tyler-macinnis/manual-assistant",
            },
        },
        {
            title: "Time Capsule",
            tags: "Python · Flet · SQLite",
            icon: "code",
            description:
                "A Windows desktop memory journal: a photo-rich timeline of events with a gallery, a stats dashboard, and an \"On This Day\" greeting at launch. Data lives in a per-user SQLite database with one-file backup and restore, and a no-admin installer checks GitHub releases for updates. Unit tests and automated release workflows run on every change.",
            link: {
                label: "tyler-macinnis/time-capsule",
                url: "https://github.com/tyler-macinnis/time-capsule",
            },
        },
        {
            title: "Minimal App Killer",
            tags: "C++ · Windows · GitHub Actions",
            icon: "chip",
            description:
                "A tiny native Windows tray app: pick the apps you never want running, and it closes them the moment they start. Ships as a single executable with no dependencies, with per-app toggles, pause and resume, and run on startup. GitHub Actions builds and publishes the portable executable and installer for each tagged release.",
            link: {
                label: "tyler-macinnis/MinimalAppKiller",
                url: "https://github.com/tyler-macinnis/MinimalAppKiller",
            },
        },
        {
            title: "Windows Batch Toolkit",
            tags: "Batch · PowerShell · Windows",
            icon: "terminal",
            description:
                "My first program was a .bat file, and this is where I keep the batch scripts worth keeping: 80 small, single-file tools across system, network, files, dev, git, and fun. No installs and nothing to compile, just double-click. Every script opens with a header covering what it does, its usage, and its requirements, so the file itself is the documentation.",
            link: {
                label: "tyler-macinnis/windows-batch-toolkit",
                url: "https://github.com/tyler-macinnis/windows-batch-toolkit",
            },
        },
        {
            title: "Good Driver Incentive Program",
            tags: "AWS · Django",
            icon: "truck", // available icons: truck, bot, chip, code, terminal
            description:
                "For my senior project, I was the leader for a group project creating a Truck Driver Rewards program using AWS and Django.",
            link: null, // set to { label, url } to show a link
        },
    ],

    /* ---------- Skills (each group becomes a card) ---------- */
    skills: [
        {
            group: "languages",
            items: ["C", "C++", "C#", "Java", "Python", "Ruby"],
        },
        {
            group: "tools",
            items: ["Git", "Windows", "Linux", "Visual Studio", "AWS", "Azure DevOps"],
        },
        {
            group: "foundations",
            items: [
                "Algorithms",
                "Data Structures",
                "Systems Analysis",
                "Software Development",
                "Machine Learning",
                "OOP",
            ],
        },
        {
            group: "strengths",
            items: [
                "Microsoft Excel Certified",
                "Adaptable & Flexible",
                "Collaboration & Teamwork",
                "Organization & Time Management",
                "Excellent Communicator",
                "Strong Work Ethic",
            ],
        },
    ],

    /* ---------- Education ---------- */
    education: [
        {
            school: "Clemson University",
            link: "https://www.clemson.edu/",
            degree: "Bachelor of Science in Computer Science",
            date: "December 2022 · Final GPA: 3.28",
        },
    ],

    /* ---------- Awards ---------- */
    awards: [
        "Employee of the Month, Atlas Copco (BeaconMedaes) — October 2026",
        "Scottish Rite JROTC Medal for Scholastic Excellence and Americanism — May 2015",
        "Eagle Scout — October 2014",
    ],

    /* ---------- Hobbies / "a little more about me" ---------- */
    hobbies: [
        "Reverse Engineering",
        "Dungeons & Dragons",
        "Reading",
        "Running",
        "Hiking",
        "Gaming",
        "Watching Shows and Movies"
    ],

    /* ---------- Contact section ---------- */
    contact: {
        blurb:
            "Whether it's embedded systems, reverse engineering, AI, or anything in between — I'd love to hear from you.",
    },
};
