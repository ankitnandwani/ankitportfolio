"use client";

import { ResponsiveContainer } from '@/src/components/layout';
import { ResumeSummary } from '@/src/components/resume/ResumeSummary';
import { ResumeExperience } from '@/src/components/resume/ResumeExperience';
import { ResumeEducation } from '@/src/components/resume/ResumeEducation';
import { ResumeCertifications } from '@/src/components/resume/ResumeCertifications';
import { ResumeSkills } from '@/src/components/resume/ResumeSkills';
import { ResumeAchievements } from '@/src/components/resume/ResumeAchievements';
import React from 'react';

export const ResumePageClient: React.FC = () => {
  return (
    <div className="flex flex-col flex-1 items-center justify-center bg-zinc-50 font-sans dark:bg-black">
      <ResponsiveContainer>
        <main className="flex flex-1 w-full flex-col items-center justify-between">
          <header className="mb-12">
            <h1 className="text-3xl sm:text-4xl font-bold tracking-tight mb-4">
              Resume
            </h1>
            <p className="text-zinc-600 dark:text-zinc-400 text-lg max-w-2xl mx-auto">
              The interactive resume of Ankit Nandwani: experience, skills,
              education, certifications and achievements.
            </p>
          </header>
          <ResumeSummary />
          <ResumeExperience />
          <ResumeEducation />
          <ResumeCertifications />
          <ResumeSkills />
          <ResumeAchievements />
        </main>
      </ResponsiveContainer>
    </div>
  );
};
