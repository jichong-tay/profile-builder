import { useCallback, useEffect, useState } from "react";
import matter from "gray-matter";
import { Buffer } from "buffer";
import WebResume from "./WebResume.jsx";

if (typeof globalThis.Buffer === "undefined") {
  globalThis.Buffer = Buffer;
}

const RESUME_PATH = `${import.meta.env.BASE_URL}resume.md`;

const emptyResume = {
  name: "",
  title: "",
  location: "",
  email: "",
  phone: "",
  linkedin: "",
  github: "",
  website: "",
  summary: [],
  "professional experiences": [],
  "skills and knowledge": {},
  "online cerfification": [],
  projects: [],
  education: [],
  languages: "",
  skillCategories: [],
};

const normalizeList = (value) => {
  if (!value) return [];
  if (Array.isArray(value)) return value;
  return [value];
};

const normalizeResume = (data = {}) => {
  const experienceSource =
    data.experience ||
    data.experiences ||
    data["professional experiences"] ||
    data.professional_experiences;

  const mapExperience = normalizeList(experienceSource).map((item, idx) => ({
    id: `${item.company || "exp"}-${idx}`,
    role: item.role || "",
    company: item.company || "",
    sector: item.sector || "",
    start: item.start || "",
    end: item.end || "",
    details: normalizeList(item.details || item.bullets || []),
  }));

  const mapEducation = normalizeList(data.education).map((item, idx) => ({
    id: `${item.school || "edu"}-${idx}`,
    school: item.school || "",
    degree: item.name || item.degree || "",
    start: item.start || "",
    end: item.end || "",
    details: item.details || "",
  }));

  const mapProjects = normalizeList(data.projects).map((item, idx) => {
    const projectNamesRaw = normalizeList(item["project-name"] || []);
    // Convert project-name array (which may contain objects) to formatted strings
    const subProjects = projectNamesRaw
      .map((subItem) => {
        if (typeof subItem === "string") {
          return subItem;
        }
        // If it's an object like { "Title": "Description" }
        const keys = Object.keys(subItem);
        if (keys.length > 0) {
          const key = keys[0];
          return `${key}: ${subItem[key]}`;
        }
        return "";
      })
      .filter(Boolean);

    return {
      id: `${item.name || "proj"}-${idx}`,
      name: item.name || "",
      link: item.link || item.url || "",
      summary: item.summary || "",
      subProjects: subProjects,
    };
  });

  // Web view: LinkedIn and GitHub
  const webLinks = [];
  if (data.linkedin) {
    webLinks.push({
      id: "linkedin",
      label: "LinkedIn",
      url: data.linkedin.startsWith("http")
        ? data.linkedin
        : `https://${data.linkedin}`,
    });
  }
  if (data.github) {
    webLinks.push({
      id: "github",
      label: "GitHub",
      url: data.github.startsWith("http")
        ? data.github
        : `https://${data.github}`,
    });
  }

  // PDF view: LinkedIn and Website
  const pdfLinks = [];
  if (data.linkedin) {
    pdfLinks.push({
      id: "linkedin",
      label: "LinkedIn",
      url: data.linkedin.startsWith("http")
        ? data.linkedin
        : `https://${data.linkedin}`,
    });
  }
  if (data.website) {
    pdfLinks.push({
      id: "website",
      label: "Website",
      url: data.website.startsWith("http")
        ? data.website
        : `https://${data.website}`,
    });
  }

  // Handle skills - preserve category structure
  const skillsData =
    data["skills and knowledge"] ||
    data.skills ||
    data.skillCategories ||
    data["skills & knowledge"] ||
    {};
  const skillCategories = [];
  Object.keys(skillsData).forEach((category) => {
    const categoryValue = skillsData[category];
    const skills = normalizeList(categoryValue);
    if (skills.length > 0) {
      skillCategories.push({
        name: category,
        skills: skills,
      });
    }
  });

  // Handle summary - convert array to string
  const summaryText = Array.isArray(data.summary)
    ? data.summary.join(" ")
    : data.summary || "";

  // Handle certifications
  const certifications = normalizeList(
    data.certifications ||
      data["online cerfification"] ||
      data["online certification"]
  ).map((item) =>
    typeof item === "string" ? item : item.name || item.title || ""
  );

  return {
    name: data.name || "",
    title: data.title || "",
    location: data.location || "",
    email: data.email || "",
    phone: data.phone || "",
    linkedin: data.linkedin || "",
    website: data.website || "",
    github: data.github || "",
    summary: summaryText,
    headline: data.headline || "",
    intro: data.intro || "",
    highlights: normalizeList(data.highlights),
    webLinks,
    pdfLinks,
    skillCategories,
    certifications: certifications.filter(Boolean),
    experience: mapExperience,
    projects: mapProjects,
    education: mapEducation,
    languages: data.languages || "",
  };
};

const ContactLinePdf = ({ resume }) => {
  const items = [resume.location, resume.email, resume.phone].filter(Boolean);
  return <p className="contact-pdf">{items.join(" | ")}</p>;
};

const PdfResume = ({ resume }) => (
  <div className="pdf-sheet resume-shell">
    <div className="header pdf-header">
      <img src="/profile.jpg" alt={resume.name} className="profile-image-pdf" />
      <div className="name-block">
        <h1>{resume.name || "Your name"}</h1>
        <p className="pdf-title">{resume.title || "Your title"}</p>
        <ContactLinePdf resume={resume} />
        {resume.pdfLinks && resume.pdfLinks.length > 0 && (
          <p className="links-pdf">
            {resume.pdfLinks.map((link, idx) => (
              <span key={link.id}>
                {link.url}
                {idx < resume.pdfLinks.length - 1 ? " | " : ""}
              </span>
            ))}
          </p>
        )}
      </div>
    </div>

    <div className="section">
      <h3>Summary</h3>
      <p>{resume.summary || "Add a short summary in resume.md"}</p>
    </div>

    {resume.experience && resume.experience.length > 0 && (
      <div className="section">
        <h3>Experience</h3>
        {resume.experience.map((exp) => (
          <div className="item" key={exp.id}>
            <div className="item-header">
              <h4>{exp.role || "Role"}</h4>
              <span className="date-range">
                {[exp.start, exp.end].filter(Boolean).join(" - ")}
              </span>
            </div>
            <p className="company">{exp.company || "Company"}</p>
            {exp.details && exp.details.length > 0 && (
              <ul className="pdf-bullets">
                {exp.details.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    )}

    {resume.projects && resume.projects.length > 0 && (
      <div className="section">
        <h3>Projects</h3>
        {resume.projects.map((proj) => (
          <div className="item" key={proj.id}>
            <h4>
              {proj.name || "Project"}{" "}
              {proj.link && <span className="muted">· {proj.link}</span>}
            </h4>
            <p>{proj.summary || "Project summary"}</p>
            {proj.subProjects && proj.subProjects.length > 0 && (
              <ul>
                {proj.subProjects.map((subProj, idx) => (
                  <li key={idx}>{subProj}</li>
                ))}
              </ul>
            )}
          </div>
        ))}
      </div>
    )}

    {resume.skillCategories && resume.skillCategories.length > 0 && (
      <div className="section">
        <h3>Skills & Knowledge</h3>
        {resume.skillCategories.map((category, catIdx) => (
          <div className="skill-category-pdf" key={`cat-pdf-${catIdx}`}>
            <h4>{category.name}</h4>
            <div className="tags">
              {category.skills.map((skill, idx) => (
                <span className="tag" key={`skill-pdf-${catIdx}-${idx}`}>
                  {skill}
                </span>
              ))}
            </div>
          </div>
        ))}
      </div>
    )}

    {resume.education && resume.education.length > 0 && (
      <div className="section">
        <h3>Education</h3>
        {resume.education.map((edu) => (
          <div className="item" key={edu.id}>
            <h4>
              {edu.school || "School"} — {edu.degree || "Program"}
            </h4>
            <div className="meta">
              {(edu.start || edu.end) && (
                <span>{[edu.start, edu.end].filter(Boolean).join(" · ")}</span>
              )}
            </div>
            {edu.details && <p>{edu.details}</p>}
          </div>
        ))}
      </div>
    )}

    {resume.certifications && resume.certifications.length > 0 && (
      <div className="section">
        <h3>Certifications</h3>
        <ul>
          {resume.certifications.map((cert, idx) => (
            <li key={idx}>{cert}</li>
          ))}
        </ul>
      </div>
    )}

    {resume.languages && (
      <div className="section">
        <h3>Languages</h3>
        <p>{resume.languages}</p>
      </div>
    )}
  </div>
);

function App() {
  const [resume, setResume] = useState(emptyResume);
  const [status, setStatus] = useState("loading"); // loading | ready | error
  const [error, setError] = useState("");

  const loadResume = useCallback(async () => {
    try {
      setStatus("loading");
      setError("");
      const res = await fetch(RESUME_PATH, { cache: "no-cache" });
      if (!res.ok) {
        throw new Error(`Failed to fetch resume.md (${res.status})`);
      }
      const text = await res.text();
      const parsed = matter(text);
      const normalized = normalizeResume(parsed.data);
      setResume(normalized);
      setStatus("ready");
    } catch (err) {
      setError(err.message || "Unable to load resume.md");
      setStatus("error");
    }
  }, []);

  useEffect(() => {
    loadResume();
  }, [loadResume]);

  return (
    <div className="app">
      {status === "loading" && (
        <div className="loading-state">Loading resume…</div>
      )}
      {status === "error" && <div className="error-box">Error: {error}</div>}
      {status === "ready" && (
        <>
          <div className="web-view">
            <WebResume resume={resume} />
          </div>
          <div className="print-view">
            <PdfResume resume={resume} />
          </div>
        </>
      )}
    </div>
  );
}

export default App;
