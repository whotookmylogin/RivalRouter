import { FaFire } from "react-icons/fa";

export default function Header() {
  return (
    <header className="bg-white shadow-sm border-b border-gray-200 sticky top-0 z-10">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex items-center justify-between">
        <div className="flex items-center">
          <div className="flex items-center space-x-2">
            <FaFire className="h-8 w-8 text-primary" />
            <h1 className="text-xl font-semibold text-gray-900">Rival Prompt</h1>
          </div>
          <div className="hidden md:flex ml-8 space-x-1">
            <span className="bg-primary-100 text-primary-800 text-xs font-medium px-2.5 py-0.5 rounded-full">GPT-4o</span>
            <span className="bg-secondary-100 text-secondary-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Claude-3</span>
            <span className="bg-accent-100 text-accent-800 text-xs font-medium px-2.5 py-0.5 rounded-full">Grok-1</span>
          </div>
        </div>
        <div>
          <a 
            href="https://openrouter.ai/docs" 
            target="_blank" 
            rel="noopener noreferrer"
            className="inline-flex items-center px-3 py-2 border border-gray-300 shadow-sm text-sm leading-4 font-medium rounded-md text-gray-700 bg-white hover:bg-gray-50 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-primary"
          >
            <svg xmlns="http://www.w3.org/2000/svg" className="h-4 w-4 mr-2" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            Docs
          </a>
        </div>
      </div>
    </header>
  );
}
