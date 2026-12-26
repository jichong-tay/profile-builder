import { useRef } from "react";

const MONTHS = "Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec".split(" ");
const DATE_PATTERN = /^(\d{1,2})\/(\d{4})$/;

// "04/2025" -> 2025.25. Anything else, such as "Current", counts as today.
const toYear = (value) => {
  const match = DATE_PATTERN.exec(String(value).trim());
  if (match) return Number(match[2]) + (Number(match[1]) - 1) / 12;
  const now = new Date();
  return now.getFullYear() + now.getMonth() / 12;
};

const isDate = (value) => DATE_PATTERN.test(String(value).trim());

const formatDate = (value) => {
  const match = DATE_PATTERN.exec(String(value).trim());
  if (match) return `${MONTHS[Number(match[1]) - 1]} ${match[2]}`;
  return /^(current|present|now)$/i.test(value) ? "now" : String(value);
};

const formatRange = (start, end) =>
  start === end
    ? formatDate(start)
    : [start, end].filter(Boolean).map(formatDate).join(" to ");

const CareerChart = ({ jobs, onSelect }) => {
  const dated = jobs.filter((job) => isDate(job.start)).reverse();
  if (dated.length === 0) return null;

  // An end month is included in full, so the bar runs to the next month.
  const endOf = (job) => toYear(job.end) + 1 / 12;
  const first = Math.floor(Math.min(...dated.map((job) => toYear(job.start))));
  const last = Math.max(...dated.map(endOf));
  const percent = (year) => ((year - first) / (last - first)) * 100;

  const step = Math.max(1, Math.round((last - first) / 5));
  const ticks = [];
  for (let year = first; year < last - step / 3; year += step) ticks.push(year);

  const sectors = [...new Set(dated.map((job) => job.sector).filter(Boolean))];

  return (
    <>
      <div className="chart">
        {ticks.map((year) => (
          <span
            className="chart-tick"
            key={year}
            style={{ left: `${percent(year)}%` }}
          >
            <span>{year}</span>
          </span>
        ))}
        {dated.map((job) => {
          const left = percent(toYear(job.start));
          const right = percent(endOf(job));
          return (
            <button
              type="button"
              className={`chart-row sector-${sectors.indexOf(job.sector) % 2}`}
              key={job.id}
              onClick={() => onSelect(job.id)}
              aria-label={`${job.company}, ${formatRange(job.start, job.end)}. Show details`}
            >
              <span
                className="chart-label"
                style={
                  left < 50
                    ? { left: `${left}%` }
                    : { right: `${100 - right}%` }
                }
              >
                {job.company}
              </span>
              <span
                className="chart-bar"
                style={{ left: `${left}%`, width: `${right - left}%` }}
              />
            </button>
          );
        })}
      </div>
      <p className="chart-key">
        {sectors.map((sector, idx) => (
          <span key={sector}>
            {idx > 0 && ", then "}
            <strong className={`sector-${idx % 2}`}>
              {idx > 0 ? sector.charAt(0).toLowerCase() + sector.slice(1) : sector}
            </strong>
          </span>
        ))}
        {sectors.length > 0 && ". "}
        Tap a bar for the details.
      </p>
    </>
  );
};

const Actions = ({ resume }) => (
  <div className="actions">
    <button type="button" className="primary" onClick={() => window.print()}>
      Download resume
    </button>
    {resume.email && <a href={`mailto:${resume.email}`}>Email me</a>}
    {resume.webLinks.map((link) => (
      <a key={link.id} href={link.url} target="_blank" rel="noreferrer">
        {link.label}
      </a>
    ))}
  </div>
);

const Job = ({ job }) => {
  const [lead, ...rest] = job.details;
  return (
    <article className="job" id={job.id} tabIndex={-1}>
      <div>
        <h3>{job.company}</h3>
        <p className="job-meta">
          {job.role}
          <br />
          {formatRange(job.start, job.end)}
        </p>
      </div>
      <div>
        {lead && <p>{lead}</p>}
        {rest.length > 0 && (
          <details>
            <summary>{rest.length} more</summary>
            <ul>
              {rest.map((line, idx) => (
                <li key={idx}>{line}</li>
              ))}
            </ul>
          </details>
        )}
      </div>
    </article>
  );
};

const Band = ({ title, tone = "", children }) => (
  <section className={`band ${tone}`}>
    <div className="wrap">
      <h2>{title}</h2>
      {children}
    </div>
  </section>
);

const WebResume = ({ resume }) => {
  const jobsRef = useRef(null);

  const showJob = (id) => {
    const job = [...jobsRef.current.children].find((el) => el.id === id);
    if (!job) return;
    const details = job.querySelector("details");
    if (details) details.open = true;
    const still = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    job.scrollIntoView({ behavior: still ? "auto" : "smooth" });
    job.focus({ preventScroll: true });
  };

  return (
    <main className="site">
      <div className="wrap opening">
        <header className="masthead">
          <img src="/profile.jpg" alt="" width="52" height="52" />
          <div>
            <p className="name">{resume.name || "Your name"}</p>
            <p>{resume.title.split(/\s*\|\s*/).join(", ")}</p>
          </div>
        </header>
        <h1>{resume.headline || resume.name}</h1>
        {resume.intro && <p className="intro">{resume.intro}</p>}
        <CareerChart jobs={resume.experience} onSelect={showJob} />
        <Actions resume={resume} />
      </div>

      {resume.highlights.length > 0 && (
        <Band title="Results along the way" tone="panel">
          <dl className="figures">
            {resume.highlights.map((item) => (
              <div key={item.text}>
                <dt>{item.figure}</dt>
                <dd>{item.text}</dd>
              </div>
            ))}
          </dl>
        </Band>
      )}

      {resume.summary && (
        <Band title="About">
          <p className="about">{resume.summary}</p>
        </Band>
      )}

      {resume.experience.length > 0 && (
        <Band title="Experience" tone="panel">
          <div ref={jobsRef}>
            {resume.experience.map((job) => (
              <Job job={job} key={job.id} />
            ))}
          </div>
        </Band>
      )}

      {resume.projects.length > 0 && (
        <Band title="Projects">
          <div className="columns">
            {resume.projects.map((project) => (
              <div key={project.id}>
                <h3>
                  {project.link ? (
                    <a href={project.link} target="_blank" rel="noreferrer">
                      {project.name}
                    </a>
                  ) : (
                    project.name
                  )}
                </h3>
                <p>{project.summary}</p>
                {project.subProjects.length > 0 && (
                  <ul>
                    {project.subProjects.map((line, idx) => (
                      <li key={idx}>{line}</li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        </Band>
      )}

      {resume.skillCategories.length > 0 && (
        <Band title="Skills" tone="panel">
          <div className="columns">
            {resume.skillCategories.map((category) => (
              <div key={category.name}>
                <h3>{category.name}</h3>
                <p>{category.skills.join(", ")}</p>
              </div>
            ))}
          </div>
        </Band>
      )}

      {(resume.education.length > 0 || resume.certifications.length > 0) && (
        <Band title="Education and certifications">
          <div className="columns">
            {resume.education.length > 0 && (
              <div>
                <h3>Education</h3>
                {resume.education.map((item) => (
                  <p className="course" key={item.id}>
                    <strong>{item.degree}</strong>
                    <br />
                    {[item.school, formatRange(item.start, item.end)]
                      .filter(Boolean)
                      .join(", ")}
                  </p>
                ))}
              </div>
            )}
            {resume.certifications.length > 0 && (
              <div>
                <h3>Certifications</h3>
                <ul>
                  {resume.certifications.map((name) => (
                    <li key={name}>{name}</li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        </Band>
      )}

      <footer>
        <Band title="Get in touch" tone="teal">
          <Actions resume={resume} />
          <p className="contact-details">
            {resume.email && (
              <a href={`mailto:${resume.email}`}>{resume.email}</a>
            )}
            {resume.phone && (
              <a
                href={`https://wa.me/${resume.phone.replace(/\D/g, "")}`}
                target="_blank"
                rel="noreferrer"
              >
                {resume.phone} (WhatsApp)
              </a>
            )}
            <span>
              {[resume.location, resume.languages].filter(Boolean).join(". ")}
            </span>
          </p>
        </Band>
      </footer>
    </main>
  );
};

export default WebResume;
