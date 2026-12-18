import Link from "next/link";
import { NewStudyForm } from "@/components/NewStudyForm.tsx";
import { SiteHeader } from "@/components/SiteHeader.tsx";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div>
            <h1>Find out why people do what they do</h1>
            <p className="lead">
              AskWhy interviews people for you over chat. When an answer is vague, it asks why. Then it shows you the common
              reasons, with the exact words people used.
            </p>
            <NewStudyForm />
          </div>

          <figure className="compare" aria-label="Example of a form answer next to an AskWhy interview">
            <div className="compare-form">
              <p className="compare-label">What a form tells you</p>
              <p>Do you eat breakfast in the mess?</p>
              <ul>
                <li>Daily</li>
                <li className="picked">Rarely</li>
                <li>Never</li>
              </ul>
            </div>
            <div className="compare-chat">
              <p className="compare-label">What AskWhy finds out</p>
              <p className="asked">Subah breakfast ka kya scene rehta hai?</p>
              <p className="said">Rarely jaata hoon yaar</p>
              <p className="asked">Rarely kyun? Last time kya hua tha?</p>
              <p className="said">
                Gaya tha, par <mark>line itni lambi thi ki 9 baje ki class miss ho gayi</mark>
              </p>
            </div>
            <figcaption>Example conversation</figcaption>
          </figure>
        </section>

        <section className="steps">
          <h2>How it works</h2>
          <ol>
            <li>
              <h3>Write your goal</h3>
              <p>The AI drafts five open questions. You change anything you like.</p>
            </li>
            <li>
              <h3>Share one link</h3>
              <p>People answer on their phone in about five minutes, by typing or speaking, in Hindi, English or a mix.</p>
            </li>
            <li>
              <h3>Read the reasons</h3>
              <p>See what people have in common, how many said it, and whether you have heard enough.</p>
            </li>
          </ol>
        </section>

        <section className="proof">
          <div>
            <h2>Every quote is checked</h2>
            <p>
              AI can make up quotes. AskWhy looks for each one in the person’s actual answer and removes it if the words are
              not there. People are counted by the software too, so the numbers are never the AI’s guess.
            </p>
            <Link href="/r/sample" className="button secondary">
              See a sample report
            </Link>
          </div>
          <ul className="proof-list" aria-label="Example of checked quotes">
            <li>
              <mark>line itni lambi thi</mark>
              <span className="found">Found in Person 1’s answer</span>
            </li>
            <li>
              <s>The mess food is terrible</s>
              <span className="removed">Nobody said this, so it is removed</span>
            </li>
          </ul>
        </section>
      </main>
      <footer className="site-footer">
        <p>
          A student project by <a href="https://aditya-mukesh.vercel.app">Aditya Mukesh</a>. Inspired by research on{" "}
          <a href="https://echovane.com">Echovane</a>; not connected to them.
        </p>
      </footer>
    </>
  );
}
