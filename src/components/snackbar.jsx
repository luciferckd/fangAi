export default function Snackbar({ snackbar }) {
  return snackbar.open ? (
    <div
      role='status'
      className='snackbar'
    >
      {snackbar.message}
    </div>
  ) : null;
}
