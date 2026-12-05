import type { Phase } from '../../domain/time';
import { CaptureCard } from '../day/CaptureCard';
import { EvidenceCard } from '../day/EvidenceCard';
import { HunchCard } from '../day/HunchCard';
import { IncubationCard } from '../day/IncubationCard';
import { NapCard } from '../day/NapCard';
import { DaydreamCard } from '../evening/DaydreamCard';
import { FreewriteCard } from '../evening/FreewriteCard';
import { HarvestCard } from '../evening/HarvestCard';
import { QuestionCard } from '../evening/QuestionCard';
import { SelfTalkCard } from '../evening/SelfTalkCard';
import { AffirmationsCard } from '../morning/AffirmationsCard';
import { PlanCard } from '../morning/PlanCard';
import { VizCard } from '../morning/VizCard';
import { WakeCard } from '../morning/WakeCard';

/** The prototype's card order per segment. */
export function PhaseCards({ phase }: { phase: Phase }) {
  if (phase === 'morning')
    return (
      <>
        <WakeCard />
        <PlanCard />
        <VizCard />
        <AffirmationsCard />
      </>
    );
  if (phase === 'day')
    return (
      <>
        <EvidenceCard />
        <IncubationCard />
        <NapCard />
        <HunchCard />
        <CaptureCard />
      </>
    );
  return (
    <>
      <FreewriteCard />
      <DaydreamCard />
      <SelfTalkCard />
      <HarvestCard />
      <QuestionCard />
    </>
  );
}
