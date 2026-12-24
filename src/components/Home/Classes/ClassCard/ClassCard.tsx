"use client";

import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardFooter } from "@/components/ui/card";
import { motion } from "framer-motion";
import { ClassItem } from "@/types/classes";
import Image from "next/image";
import { getYoutubeThumbnail } from "../../../../utils/getYoutubeThumbnail";
import { getYoutubeEmbedUrl } from "@/utils/youtube";

interface ClassCardProps {
  cls: ClassItem;
}

const ClassCard: React.FC<ClassCardProps> = ({ cls }) => {
  const thumbnail = getYoutubeThumbnail(cls.videoUrl);
  const embedUrl = getYoutubeEmbedUrl(cls.videoUrl);

  return (
    <motion.div whileHover={{ y: -5 }} transition={{ duration: 0.2 }}>
      <Card className="h-full overflow-hidden cursor-pointer transition-shadow hover:shadow-lg">
        <div className="relative aspect-video w-full bg-gray-100">
          {embedUrl ? (
            <iframe
              src={embedUrl}
              title={cls.title}
              className="absolute inset-0 h-full w-full"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              referrerPolicy="strict-origin-when-cross-origin"
              allowFullScreen
            />
          ) : thumbnail ? (
            <Image
              src={thumbnail}
              alt={cls.title}
              fill
              className="object-cover"
            />
          ) : (
            <div className="bg-gray-200 w-full h-full flex items-center justify-center">
              No Thumbnail
            </div>
          )}

          {cls.recordAvailable && (
            <Badge className="absolute top-2 right-2 bg-primary/80">Recorded</Badge>
          )}
        </div>

        <CardHeader className="p-4 pt-2">
          <h4 className="font-semibold text-lg line-clamp-2">{cls.title}</h4>
          <p className="text-sm text-muted-foreground mt-1">{cls.module.title}</p>
        </CardHeader>

        <CardContent className="p-4 pt-0 flex justify-between items-center">
          <div className="flex gap-2">
            <Badge variant="secondary">{cls.duration} min</Badge>
            <Badge variant={cls.isPublic ? "default" : "outline"}>
              {cls.isPublic ? "Preview" : "Student"}
            </Badge>
          </div>
        </CardContent>

        <CardFooter className="p-4 pt-0 text-xs text-muted-foreground">
          Created: {new Date(cls.createdAt).toLocaleDateString()}
        </CardFooter>
      </Card>
    </motion.div>
  );
};

export default ClassCard;
