/**
 * Public event content for the IEEE PES BMSIT&M Events page.
 *
 * Event categorisation is date-driven:
 * - startDate/endDate determine whether an event is upcoming, ongoing, or past.
 * - statusOverride is reserved for exceptional records where an exact date
 *   is not available in the source material (for example, older reports).
 *
 * galleryQuery is matched against the event categories returned by the
 * existing Gallery backend at runtime. If no matching Cloudinary category
 * exists, Gallery intentionally falls back to "All".
 */
const eventsData = [
  {
    id: "watt-next",
    title: "Watt Next",
    startDate: "2025-10-25",
    endDate: "2025-10-25",
    displayDate: "October 25, 2025",
    shortDescription:
      "A technical conclave bringing together students and industry perspectives across motor design, analog design and embedded systems.",
    description:
      "Watt Next: A Tech Conclave was a collaborative event organized by IEEE CASS and IEEE PES student branches at BMSIT&M. The conclave brought students insights into Electromagnetic Motor Design, Analog Design and Embedded Systems through expert sessions and interactive discussions. The sessions connected engineering fundamentals with industry applications, covering topics such as motor design and simulation, analog circuit design, embedded systems, semiconductors, automotive technologies and career pathways. The event concluded with an interactive Q&A, giving participants an opportunity to engage directly with the speakers and explore career opportunities in core electronics domains.",
    galleryQuery: "Watt Next",
    vtoolsUrl: "https://events.vtools.ieee.org/m/510298",
  },

  {
    id: "kill-switch",
    title: "Kill Switch",
    startDate: "2025-10-01",
    endDate: "2025-10-31",
    displayDate: "October 2025",
    shortDescription:
      "A technical mystery-solving challenge combining investigation, engineering concepts, communication and teamwork.",
    description:
      "Kill Switch: Engineering Minds in Action was designed as a multi-stage technical and creative investigation. Teams worked as investigators to determine the cause and motive behind a fictional professor's death by solving clues rooted in circuit analysis, digital logic, microcontrollers, signal processing, sensors and communication systems. Each solved clue unlocked another stage of the investigation, eventually leading teams towards a final explanation of the technical cause and motive. The event registered 23 teams with 102 participants and emphasized analytical thinking, creativity, collaborative problem-solving and practical application of engineering knowledge.",
    galleryQuery: "Kill Switch",
    vtoolsUrl: "https://events.vtools.ieee.org/m/531641",
  },

  {
    id: "intro-to-ieee-pes",
    title: "Intro to IEEE PES",
    startDate: "2025-09-25",
    endDate: "2025-09-25",
    displayDate: "September 25, 2025",
    shortDescription:
      "An orientation session introducing students to IEEE PES, its goals and the opportunities available through the society.",
    description:
      "An orientation session for new members to understand the IEEE Power & Energy Society, its goals and the opportunities available through the student chapter.",
    galleryQuery: "Intro to IEEE PES",
  },

  {
    id: "empowered",
    title: "EmpowerEd",
    startDate: "2025-09-05",
    endDate: "2025-09-05",
    displayDate: "September 05, 2025",
    shortDescription:
      "A community outreach initiative introducing students to renewable energy, robotics and artificial intelligence.",
    description:
      "EmpowerEd was a community outreach initiative focused on introducing students to Renewable Energy Sources, Robotics and Artificial Intelligence through accessible learning activities.",
    galleryQuery: "EmpowerEd",
  },

  {
    id: "outreach-programme-1",
    title: "Outreach Programme - 1",
    startDate: "2025-08-21",
    endDate: "2025-08-21",
    displayDate: "August 21, 2025",
    shortDescription:
      "A hands-on outreach programme combining robotics, cybersecurity awareness, digital tools and creative problem-solving activities.",
    description:
      "The PES Outreach Program was designed to inspire school students by combining technical learning with creativity and hands-on activities. The programme included robotics workshops featuring builds such as a Smart Dustbin and an Obstacle Avoider bot, a cybersecurity awareness activity focused on phishing and online threats, introductions to tools such as Canva and Tinkercad, an 'AI for My Village/City' design challenge, and a no-code website activity. Around 80 students participated with support from 25 IEEE volunteers, gaining exposure to robotics, cybersecurity, digital tools, teamwork and problem-solving.",
    galleryQuery: "Outreach Programme - 1",
    vtoolsUrl: "https://events.vtools.ieee.org/m/515846",
  },

  {
    id: "pause-breathe-succeed",
    title: "Pause. Breathe. Succeed.",
    startDate: "2025-09-11",
    endDate: "2025-09-11",
    displayDate: "September 11, 2025",
    shortDescription:
      "A career-readiness session focused on managing stress, academic pressure and career challenges while making informed decisions.",
    description:
      "Pause. Breathe. Succeed. Mental Health in Career Life was a career-readiness talk proposed for students of the Electrical and Electronics Engineering Department at BMSIT&M. Featuring psychiatrist Dr. Padmakshi Lokesh, the session focused on awareness of mental-health challenges associated with academic and career pressures, along with practical guidance on coping mechanisms and informed career decision-making. The programme was intended to help students approach academic and career challenges with greater awareness and healthier strategies.",
    galleryQuery: "Pause Breathe and Succeed",
    vtoolsUrl: "https://events.vtools.ieee.org/m/518751",
  },

  {
    id: "outreach-programme-2",
    title: "Outreach Programme - 2",
    startDate: "2025-09-05",
    endDate: "2025-09-05",
    displayDate: "September 5, 2025",
    shortDescription:
      "An outreach programme introducing students to cybersecurity, artificial intelligence, robotics and hands-on electronics through RC-car building.",
    description:
      "PES Outreach Tumakuru aimed to introduce students to emerging technologies including Cybersecurity, Artificial Intelligence and Robotics, while also discussing the influence of social media. The programme combined presentations with a hands-on robotics workshop in which students learned about motors, Arduino, motor drivers and other basic components before building and testing RC cars in teams. Around 60 students participated with guidance from 12 IEEE PES volunteers, and the report states that all student teams successfully built functional RC cars.",
    galleryQuery: "Outreach Programme - 2",
    vtoolsUrl: "https://events.vtools.ieee.org/m/516607",
  },

  {
    id: "next-gen-ev-innovation",
    title:
      "Next-Gen EV Innovation: A Holistic Blend of Mechanical Design, Electrical System, and AI Intelligence",
    startDate: "2026-01-19",
    endDate: "2026-01-21",
    displayDate: "January 19–21, 2026",
    shortDescription:
      "An event listed in the IEEE PES event archive covering next-generation electric-vehicle innovation across mechanical, electrical and AI domains.",
    description:
      "The supplied vTools page for this event is currently redirecting to the general vTools Events page, so the event report content could not be retrieved and independently summarized. The event has nevertheless been retained in the Past Events archive using the supplied official event title.",
    galleryQuery: "Next-Gen EV Innovation",
    vtoolsUrl: "https://events.vtools.ieee.org/m/558951",
  },

  {
    id: "pes-open-day",
    title: "PES Open Day",
    startDate: "2026-03-13",
    endDate: "2026-03-13",
    displayDate: "March 13, 2026",
    shortDescription:
      "An interactive IEEE Open Day experience featuring energy auditing, a power-system fault detection game and a technical quiz.",
    description:
      "As part of the IEEE Open Day at BMSIT&M, the IEEE PES Student Chapter organized a technical and interactive stall built around three activities: an Energy Auditing Initiative, Blackout Rescue and WATT A QUIZ! – Race Against Time. Participants explored energy management and efficiency through a departmental energy-audit study, experienced a simulated power-system fault scenario requiring fault identification and restoration, and tested their electrical engineering knowledge through a fast-paced quiz covering fundamentals, power systems, renewable energy and emerging technologies. The activities attracted students from different years and departments and connected theoretical concepts with practical, hands-on learning.",
    galleryQuery: "Open Day 2026",
    vtoolsUrl: "https://events.vtools.ieee.org/m/550488",
  },
];

export default eventsData;
