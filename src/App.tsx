import Header from './components/Header'
import ScriptWaveformPanel from './components/ScriptWaveformPanel'
import VisualStagePanel from './components/VisualStagePanel'

export default function App() {
  return (
    <div className="h-full w-full">
      <div className="max-w-7xl mx-auto px-4 py-4 space-y-4">
        <Header />
        <div className="grid grid-cols-10 gap-4 h-[calc(100vh-8rem)]">
          <div className="col-span-4 h-full"><ScriptWaveformPanel /></div>
          <div className="col-span-6 h-full"><VisualStagePanel /></div>
        </div>
      </div>
    </div>
  )
}