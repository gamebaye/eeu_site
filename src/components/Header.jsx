import eeuLogo from '../assets/eeu-logo.jpg';

export function Header() {
  return (
    <header>
      <img
        className="brandlogo"
        src={eeuLogo}
        alt="Ethiopian Electric Utility logo"
      />
      <h1>Site Category Assessment</h1>
      <p>Digital assessment aligned with EEU Site Category Study procedure</p>
    </header>
  );
}
