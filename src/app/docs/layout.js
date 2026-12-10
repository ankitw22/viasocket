import '../developers/fonts.scss';
import Header from '../developers/Header';

// viasocket.com/docs: the docs for people. The same addresses with .md are the docs for agents.
export default function DocsLayout({ children }) {
    return (
        <div className="font-docs-sans bg-docs-bg text-docs-ink text-[16px] leading-[1.65] min-h-screen">
            <Header />
            {children}
        </div>
    );
}
