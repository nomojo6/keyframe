import { Link } from "react-router-dom";

const contact = import.meta.env.VITE_CONTACT_EMAIL as string | undefined;

function Contact() {
  return contact
    ? <p>Questions or removal requests: <a href={`mailto:${contact}`}>{contact}</a>.</p>
    : <p>Questions or removal requests can be sent to the site owner through the channel you found this site on.</p>;
}

export function Terms() {
  return <article className="page legal" aria-labelledby="terms-heading">
    <h1 id="terms-heading">Terms of use</h1>
    <p className="sub">Keyframe is a discovery site for movies and TV shows.</p>
    <h2>What Keyframe is</h2>
    <p>Keyframe helps you find titles, read about them and keep a personal list. It does not host or store video files. Playback is provided by third-party players embedded in the page, and trailers come from YouTube.</p>
    <h2>Content and availability</h2>
    <p>Titles, artwork and descriptions are supplied by third parties and may be incomplete, out of date or unavailable in your region. Keyframe makes no promise that any title will be available or that the site will be uninterrupted.</p>
    <h2>Your responsibility</h2>
    <p>You are responsible for making sure that what you watch is lawful where you live. Do not misuse the site, attempt to disrupt it, or use automated tools to copy its catalogue.</p>
    <h2>Rights holders</h2>
    <p>If you hold rights in something that appears on Keyframe and want it removed, get in touch and it will be reviewed promptly.</p>
    <Contact />
    <p><Link to="/privacy">Privacy</Link></p>
  </article>;
}

export function Privacy() {
  return <article className="page legal" aria-labelledby="privacy-heading">
    <h1 id="privacy-heading">Privacy</h1>
    <p className="sub">Short version: no account, and your list stays in your browser.</p>
    <h2>What stays on your device</h2>
    <p>Your watchlist, watch history, progress and recent searches are saved in your browser's local storage. They are not sent to Keyframe's servers and clear if you clear your browser data.</p>
    <h2>What third parties receive</h2>
    <p>Pages request catalogue data and images through Keyframe's own servers. When you open a trailer, YouTube loads in the page and may set its own cookies. When you play a title, the third-party player provider loads in the page and sees what any website you visit sees, such as your IP address. Keyframe's hosting provider keeps ordinary server logs.</p>
    <h2>What Keyframe does not do</h2>
    <p>Keyframe does not ask for your name or email, does not sell data, and does not build advertising profiles.</p>
    <Contact />
    <p><Link to="/terms">Terms of use</Link></p>
  </article>;
}
