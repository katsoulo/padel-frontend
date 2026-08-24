function ErrorBox({ text }) {
  return (
    <div className="bg-red-500/10 border border-red-500/30 text-red-400 text-xs rounded-lg px-3 py-2">{text}</div>
  );
}

export default ErrorBox;
