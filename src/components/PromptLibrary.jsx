import { useState } from 'react';
import {
  ArrowUpRight,
  CodeXml,
  GraduationCap,
  Lightbulb,
  PenLine,
  Search,
} from 'lucide-react';
import Dialog from './Dialog';
import prompts from '../data/prompts.json';

const categories = {
  Write: PenLine,
  Brainstorm: Lightbulb,
  Code: CodeXml,
  Learn: GraduationCap,
};

export function Suggestions({ onSelect }) {
  return (
    <div className='suggestions'>
      {Object.keys(categories).map((name) => {
        const Icon = categories[name];
        return (
          <button
            key={name}
            onClick={() => onSelect(name)}
          >
            <Icon className={name} />
            {name}
          </button>
        );
      })}
    </div>
  );
}

export default function PromptLibrary({ initialCategory, choose, close }) {
  const [category, setCategory] = useState(initialCategory);
  const [search, setSearch] = useState('');
  const matches = prompts.filter(
    ({ act, category: group, prompt }) =>
      (!category || group === category) &&
      (act + ' ' + prompt).toLowerCase().includes(search.trim().toLowerCase()),
  );
  return (
    <Dialog
      title='Prompt library'
      close={close}
    >
      <label className='search'>
        <Search />
        <input
          data-focus
          placeholder='Search prompts'
          aria-label='Search prompts'
          value={search}
          onChange={(e) => setSearch(e.target.value)}
        />
      </label>
      <div className='filters'>
        {['', ...Object.keys(categories)].map((name) => (
          <button
            key={name}
            aria-pressed={category === name}
            onClick={() => setCategory(name)}
          >
            {name || 'All'}
          </button>
        ))}
      </div>
      <div className='results'>
        {matches.map(({ act, prompt, category }) => {
          const Icon = categories[category];
          return (
            <button
              key={act}
              onClick={() => choose(prompt)}
            >
              <Icon className={category} />
              <span>
                <strong>{act}</strong>
                <span>{prompt}</span>
              </span>
              <ArrowUpRight />
            </button>
          );
        })}
        {!matches.length && <p>No prompts match this search.</p>}
      </div>
      <small>
        Adapted from{' '}
        <a
          href='https://huggingface.co/datasets/fka/prompts.chat'
          target='_blank'
          rel='noreferrer'
        >
          prompts.chat on Hugging Face
        </a>
      </small>
    </Dialog>
  );
}
