const STEPS = [
  { title: 'Choose the exact bay', text: 'This is the rooftop as it is now. Every bay has a sensor and a light, so you see what is free before you start the engine.' },
  { title: 'The barrier knows your plate', text: 'No ticket and no app. A camera reads the plate you booked with, the arm lifts, and the screen shows your bay number.' },
  { title: 'Park under your light', text: 'Your bay glows blue while it waits for you and turns red once you are in. Nobody else can book it.' },
];

export default function HowItWorks() {
  return (
    <section id="how" aria-label="How it works">
      {STEPS.map((step, i) => (
        <div key={step.title} className="chapter" data-shot={i + 1}>
          <div className="copy" data-reveal>
            <span className="step">{i + 1}</span>
            <h2>{step.title}</h2>
            <p>{step.text}</p>
          </div>
        </div>
      ))}
    </section>
  );
}
