export default function ScentNotes({ notes, limit }) {
  const visible = limit ? notes.slice(0,limit) : notes;
  return <ul className="scent-note-list">{visible.map(({name,description},index)=><li key={`${name}-${index}`}><strong>{name}</strong><span>{description}</span></li>)}</ul>;
}
