// FAQ visible d'une page guide : une question (h3) suivie de sa réponse. Le pré-rendu relit ce bloc [data-faq]
// pour écrire le JSON-LD FAQPage : le texte affiché et le balisage ne peuvent donc pas diverger.
import type { ReactNode } from 'react';
import { Card } from '../ui';

export type QuestionReponse = { question: string; reponse: ReactNode };

export function FaqSection({ titre, questions }: { titre: string; questions: QuestionReponse[] }) {
  return (
    <Card id="faq" kicker="Questions fréquentes" title={titre}>
      <div className="ui-prose" data-faq>
        {questions.map((q) => (
          <div key={q.question}>
            <h3>{q.question}</h3>
            {q.reponse}
          </div>
        ))}
      </div>
    </Card>
  );
}
