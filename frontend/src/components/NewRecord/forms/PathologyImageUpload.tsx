import { InboxOutlined } from "@ant-design/icons";
import type { UploadProps } from "antd";
import { Upload, Typography, message } from "antd";
import React from "react";
import { useTranslation } from "react-i18next";
import styles from "../new-record.module.css";

const { Dragger } = Upload;
const { Text } = Typography;

const ALLOWED_TYPES = ["image/png", "image/jpeg", "image/tiff", "image/bmp", "image/webp"];
const MAX_SIZE_MB = 50;

interface PathologyImageUploadProps {
  onFileSelected: (file: File | null) => void;
  selectedFile: File | null;
}

const PathologyImageUpload: React.FC<PathologyImageUploadProps> = ({
  onFileSelected,
  selectedFile,
}) => {
  const { t } = useTranslation();

  const uploadProps: UploadProps = {
    name: "image",
    multiple: false,
    accept: ALLOWED_TYPES.join(","),
    maxCount: 1,
    beforeUpload: (file) => {
      const isValidType = ALLOWED_TYPES.includes(file.type);
      if (!isValidType) {
        message.error(t("newRecord_image_invalidType") ?? "Unsupported file type");
        return Upload.LIST_IGNORE;
      }
      const isValidSize = file.size / 1024 / 1024 < MAX_SIZE_MB;
      if (!isValidSize) {
        message.error(
          (t("newRecord_image_tooLarge") ?? `File must be smaller than ${MAX_SIZE_MB}MB`)
        );
        return Upload.LIST_IGNORE;
      }
      onFileSelected(file);
      return false; // Prevent auto-upload; we'll submit manually
    },
    onRemove: () => {
      onFileSelected(null);
    },
    fileList: selectedFile
      ? [
          {
            uid: "-1",
            name: selectedFile.name,
            status: "done",
            size: selectedFile.size,
            type: selectedFile.type,
          } as any,
        ]
      : [],
  };

  return (
    <div className={styles.geneInfo}>
      <Text strong style={{ marginBottom: 12, display: "block" }}>
        {t("newRecord_pathologyImage") ?? "病理图片"}
      </Text>
      <Dragger {...uploadProps}>
        <p className="ant-upload-drag-icon">
          <InboxOutlined />
        </p>
        <p className="ant-upload-text">
          {t("newRecord_image_clickOrDrag") ?? "点击或拖拽上传病理图片"}
        </p>
        <p className="ant-upload-hint">
          {t("newRecord_image_hint") ??
            `支持 PNG、JPEG、TIFF、BMP、WebP 格式，最大 ${MAX_SIZE_MB}MB`}
        </p>
      </Dragger>
    </div>
  );
};

export default PathologyImageUpload;
