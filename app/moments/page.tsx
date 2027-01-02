import PageTransition from '../../components/PageTransition';
import MomentList from './MomentList';
import { siteConfig } from '../../siteConfig';
import { connection } from 'next/server';
import { getSiteMoments } from '../../lib/siteData';
import { getWallPhotos } from '../../lib/photosStore';

export const metadata = {
  alternates: { canonical: "/moments" },
  title: "说说 | " + siteConfig.title,
  description: "用文字和照片记录生活",
};

export default async function MomentsPage() {
  await connection();
  const [allMoments, photos] = await Promise.all([getSiteMoments(), getWallPhotos()]);

  return (
    <div className="min-h-[calc(100dvh-var(--site-dock-height))] relative pb-4 md:pb-10 flex flex-col">
      <PageTransition className="flex-1 flex flex-col">
        <MomentList
          moments={allMoments}
          photos={photos}
          authorName={siteConfig.authorName}
          avatarUrl={siteConfig.avatarUrl}
        />
      </PageTransition>
    </div>
  );
}
