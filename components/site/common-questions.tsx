import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion';
import type { Question } from '@/content/faq';
import { cn } from '@/lib/utils';
import { SectionHeading } from './section-heading';
import { focusRing } from './styles';

/** Shows only the questions that have an answer, and nothing when none has. */
export function CommonQuestions({ questions }: { questions: Question[] }) {
  const answered = questions.filter(({ answer }) => answer.trim());
  if (answered.length === 0) return null;

  return (
    <section>
      <SectionHeading title="Common questions" />
      <div className="mx-auto mt-10 max-w-3xl px-6">
        <Accordion type="multiple" className="border-t">
          {answered.map(({ question, answer }) => (
            <AccordionItem key={question} value={question}>
              <AccordionTrigger
                className={cn('min-w-0 gap-4 py-5 text-left text-lg font-normal', focusRing)}
              >
                <span className="min-w-0 break-words">{question}</span>
              </AccordionTrigger>
              <AccordionContent className="break-words pb-6 pt-2 text-base leading-relaxed">
                {answer}
              </AccordionContent>
            </AccordionItem>
          ))}
        </Accordion>
      </div>
    </section>
  );
}
