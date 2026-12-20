import { useProjectLink } from './project-market-links';

export default function GameHudHandoffArticle() {
  const projectLink = useProjectLink();

  return <article className="resource-article">
    <header className="section resource-article-header">
      <nav className="breadcrumbs" aria-label="Breadcrumb">
        <a href="/">Home</a><span>/</span><a href="/resources/">Resources</a><span>/</span><span aria-current="page">Game HUD handoff checklist</span>
      </nav>
      <p className="resource-kicker">Guide · Game UI/UX · <time dateTime="2026-11-22">November 22, 2026</time></p>
      <h1>Game HUD design handoff checklist</h1>
      <p className="resource-intro">Give developers the states, input rules and device checks they need to build a HUD for touch and controller.</p>
      <p className="resource-byline">By NasyrTech</p>
    </header>
    <figure className="section resource-article-image">
      <img src="/images/resources/game-hud-handoff.webp" alt="Two printed game HUD layouts and three interface symbol cards on a studio desk" width="1440" height="960" decoding="async"/>
      <figcaption>Original concept illustration created for NasyrTech.</figcaption>
    </figure>
    <div className="section resource-reading">
      <p>A game HUD design handoff documents what players see during gameplay, what triggers each change, which inputs work and how the team will verify the result. Give developers annotated layouts, a state matrix, component assets and acceptance checks they can run in a build.</p>
      <p><a href="/downloads/game-hud-state-matrix.csv" download>Download the editable HUD state matrix (.csv)</a></p>
      <h2>Start with one player action</h2>
      <p>In this fictional exploration game, the player scans a marker to reveal a route. The scanner becomes available in range, shows progress during the scan, and offers recovery if the player moves away. Begin by recording the one decision the player needs to make at each step.</p>
      <ul>
        <li><strong>Out of range.</strong> Explain that the player needs to move closer. Show the distance or direction if the game can supply it.</li>
        <li><strong>Ready.</strong> Show “Scan marker” with the active input prompt. Touch uses a visible target. The controller prompt uses the current binding.</li>
        <li><strong>Scanning.</strong> Show progress and accept a cancel action. The gameplay system handles repeated Scan input as part of the current attempt.</li>
        <li><strong>Complete.</strong> Confirm “Route revealed” and keep the route available on the map after the confirmation clears.</li>
        <li><strong>Interrupted.</strong> Explain why the scan stopped. When the marker is back in range, show Ready and wait for the player to start again.</li>
      </ul>
      <p>Write down which gameplay event enters or exits each state. Ask who owns that event in the engine and how the interface receives it. If a late completion arrives after cancellation, agree which event wins before two components implement competing rules.</p>
      <h2>Specify what changes when the input changes</h2>
      <p>Draw both the touch layout and the controller layout. Place touch controls where they remain usable without covering important gameplay. If the player switches to a controller during a scan, update the cancel prompt and keep the scan running. Treat a held button at the moment of the switch as held. Require a fresh press before it activates a newly available action.</p>
      <p>For HUD panels that take controller focus, such as the map, show where focus starts, what each direction selects and where it returns when the panel closes. Make the focused target visually distinct. Test switching back to touch while a panel is open. <a href="https://docs.xbox.com/build/game-principles/accessibility/xag-deep-dives/xag-112-ui-navigation">Xbox Accessibility Guideline on UI navigation</a></p>
      <h2>Make important feedback visible under pressure</h2>
      <p>Give a scan interruption a short message and a distinctive symbol. An optional sound can reinforce it. Test the same moment with the sound off and the artwork at its brightest. On supported devices, preview the smallest layout, display safe areas, larger text and a long translation. The action, status and recovery instructions should stay legible in the scene itself. <a href="https://docs.xbox.com/build/game-principles/accessibility/xbox-accessibility-guidelines">Xbox Accessibility Guidelines</a></p>
      <h2>Put acceptance checks beside the Figma frames</h2>
      <p>Share a versioned Figma link, named component variants, icon exports, typography and spacing values, localization strings, and examples of transitions. Include a matrix row for each state, with entry and exit events, visible feedback, supported actions and a measurable result. Agree on who signs off after the check runs in the engine.</p>
      <p>One useful check starts on touch. Begin scanning, connect a controller, then move out of range. Pass when progress survives the input switch, the controller prompt reflects the active binding, the interruption explains the cause, and the scanner returns to Ready after the player moves back in range.</p>
      <h2>Need a hand with the interface?</h2>
      <p>Explore NasyrTech’s <a href="/services/game-ui-ux/">Game UI/UX design service</a> or download the <a href="/downloads/game-ui-ux-screen-brief.txt" download>screen brief</a> for a second example. Share your target devices, gameplay loop and one state your team needs to resolve. <a href={projectLink('/contact/?service=games-experiences&offering=game-ui-ux#project-brief')}>Discuss your game interface</a></p>
    </div>
  </article>;
}
