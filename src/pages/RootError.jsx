import { Link } from 'react-router-dom';
import fox from '../assets/fox.svg';

export default function RootError() {
  return (
    <main className='auth'>
      <title>Unable to open chat · FangAI</title>
      <div className='auth-card'>
        <img
          src={fox}
          width='54'
          alt='FangAI'
        />
        <h1>Unable to open this chat</h1>
        <p>
          Check your connection or switch to the profile that created the chat.
        </p>
        <Link
          className='primary'
          to='/'
        >
          Back to FangAI
        </Link>
      </div>
    </main>
  );
}
