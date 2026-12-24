import { Check, Cloud, Cpu } from 'lucide-react';

const models = [
  {
    id: 'local',
    icon: Cpu,
    name: 'SmolLM2 360M',
    description: 'Runs in your browser. The first download is about 365 MB.',
  },
  {
    id: 'gemini',
    icon: Cloud,
    name: 'Gemini',
    description:
      'Uses an API key. Sending a message shares this chat with Google.',
  },
];

export default function ModelOptions({ provider, onSelect, busy }) {
  return models.map((model) => {
    const Icon = model.icon;
    const selected = provider === model.id;
    return (
      <button
        key={model.id}
        disabled={busy}
        aria-pressed={selected}
        onClick={() => onSelect(model.id)}
      >
        <Icon />
        <span>
          {model.name}
          <small>{model.description}</small>
        </span>
        {selected && <Check />}
      </button>
    );
  });
}
