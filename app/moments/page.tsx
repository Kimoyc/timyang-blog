import Navbar from '../../components/Navbar';
import PageTransition from '../../components/PageTransition';
import MomentList from './MomentList';
import { siteConfig } from '../../siteConfig';
import { connection } from 'next/server';
import { getSiteMoments } from '../../lib/siteData';
import { getWallPhotos } from '../../lib/photosStore';

export const metadata = {
  title: "说说与照片 | " + siteConfig.title,
  description: "生活动态与照片记录",
};

export default async function MomentsPage() {
  await connection();
  const [allMoments, photos] = await Promise.all([getSiteMoments(), getWallPhotos()]);

  return (
    <div className="min-h-screen relative pb-10 flex flex-col">
      <Navbar />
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
