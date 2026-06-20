

function App() {
  return (
    <div className="min-h-screen bg-slate-950 text-white flex flex-col items-center justify-center p-6">
      <header className="text-center">
        <h1 className="text-5xl font-extrabold tracking-tight text-transparent bg-clip-text bg-gradient-to-r from-teal-400 to-emerald-400 mb-4">
          FlowCare
        </h1>
        <p className="text-slate-400 text-lg max-w-md mx-auto">
          FlowCare Frontend Running
        </p>
      </header>
      <main className="mt-12 max-w-4xl w-full grid grid-cols-1 md:grid-cols-3 gap-6">
        <div className="bg-slate-900/50 border border-slate-800/50 backdrop-blur rounded-xl p-6 shadow-xl hover:border-teal-500/50 transition">
          <h2 className="text-xl font-bold text-teal-400 mb-2">Frontend</h2>
          <p className="text-sm text-slate-400">React, Vite, Tailwind CSS configured and ready.</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-800/50 backdrop-blur rounded-xl p-6 shadow-xl hover:border-emerald-500/50 transition">
          <h2 className="text-xl font-bold text-emerald-400 mb-2">Backend</h2>
          <p className="text-sm text-slate-400">Node, Express, Socket.io configured for CommonJS.</p>
        </div>
        <div className="bg-slate-900/50 border border-slate-800/50 backdrop-blur rounded-xl p-6 shadow-xl hover:border-teal-500/50 transition">
          <h2 className="text-xl font-bold text-teal-400 mb-2">Shared</h2>
          <p className="text-sm text-slate-400">TypeScript models shared seamlessly across workspaces.</p>
        </div>
      </main>
    </div>
  );
}

export default App;
