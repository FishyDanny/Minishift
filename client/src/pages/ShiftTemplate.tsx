import {
  Box,
  Container,
  Typography,
  Tabs,
  Tab,
  Button,
  Dialog,
  DialogContent,
  DialogTitle,
  TextField,
  DialogActions,
} from '@mui/material';
import axios from 'axios';
import React, { use, useEffect, useState } from 'react';
import { colors } from '../theme/colors';
import { getUser } from 'src/utils/sessionUtils';
import {
  DraftTemplate,
  enumStatus,
  Template,
  TemplateRoster,
  DraftRoster,
  DraftShift,
} from '../utils/createTemplate';
import { BACKEND_URL } from 'src/config';
import { grey } from '@mui/material/colors';
import { createTemplateExpression } from 'typescript';
import e from 'express';

export default function ShiftTemplate() {
  const [status, setStatus] = useState(enumStatus.Published);
  const [publishedTemplates, setPublishedTemplates] = useState<Template[]>([]);
  const [draftTemplates, setDraftTemplates] = useState<Template[]>([]);
  const [archivedTemplates, setArchivedTemplates] = useState<Template[]>([]);
  const [currentTemplate, setCurrentTemplate] = useState<DraftTemplate>();
  const [creatingTemplate, create] = useState(false);
  const [createPopup, openCreate] = useState(false);
  const [templateName, setTemplateName] = useState('');

  const [user] = useState(getUser());

  const handleTemplateCreate = async (
    e: React.MouseEvent<HTMLButtonElement>,
  ) => {
    e.preventDefault();

    const draftTemplate: DraftTemplate = {
      company_id: user?.company_id ?? '',
      name: templateName,
      status: enumStatus.Draft,
      roster: [],
    };

    setCurrentTemplate(draftTemplate);
    openCreate(false);
  };

  useEffect(() => {
    const fetchAllTemplates = async () => {
      const published_template = await axios.get(
        `${BACKEND_URL}/templates/get-from-status`,
        {
          params: { companyId: user?.company_id, status: enumStatus.Published },
          headers: { 'x-employee-id': user?.id },
        },
      );
      // published_template.data.data.map((value, _) => )

      const draft_templates = await axios.get(
        `${BACKEND_URL}/templates/get-from-status`,
        {
          params: { companyId: user?.company_id, status: enumStatus.Draft },
          headers: { 'x-employee-id': user?.id },
        },
      );

      const archive_templates = await axios.get(
        `${BACKEND_URL}/templates/get-from-status`,
        {
          params: { companyId: user?.company_id, status: enumStatus.Archived },
          headers: { 'x-employee-id': user?.id },
        },
      );

      console.log('Published Templates: ', published_template.data.data);
      console.log('Draft Templates: ', draft_templates.data.data);
      console.log('Archived Templates: ', archive_templates.data.data);
    };

    fetchAllTemplates();
  }, [user]);

  return (
    <Container
      maxWidth="xl"
      sx={{ py: 3, backgroundColor: 'grey', width: '100%', minHeight: '90vh' }}
    >
      <Box sx={{ backgroundColor: colors.light.background, width: '100%' }}>
        <Tabs
          value={status}
          onChange={(_, value) => setStatus(value)}
          centered
          textColor="primary"
        >
          <Tab label="Published" value={enumStatus.Published} />
          <Tab label="Drafts" value={enumStatus.Draft} />
          <Tab label="Archived" value={enumStatus.Archived} />
          <Tab label="Create Template" value={enumStatus.Create} />
        </Tabs>

        <Box sx={{ mt: 4, textAlign: 'center' }}>
          {status === enumStatus.Published && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Published Templates{' '}
              </Typography>
              <Box sx={{ minHeight: '70vh' }}>
                {publishedTemplates.length === 0 ? (
                  <Typography variant="h6" fontStyle={'italic'}>
                    {' '}
                    No Published Templates{' '}
                  </Typography>
                ) : (
                  publishedTemplates.map((template, _) => (
                    <Box key={template.id}>{template.name}</Box>
                  ))
                )}
              </Box>
            </Box>
          )}

          {status === enumStatus.Draft && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Draft Templates{' '}
              </Typography>
              <Box sx={{ minHeight: '70vh' }}>
                {draftTemplates.length === 0 ? (
                  <Typography variant="h6" fontStyle={'italic'}>
                    {' '}
                    No Draft Templates{' '}
                  </Typography>
                ) : (
                  draftTemplates.map((template, _) => (
                    <Box key={template.id}>{template.name}</Box>
                  ))
                )}
              </Box>
            </Box>
          )}

          {status === enumStatus.Archived && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Archived Templates{' '}
              </Typography>
              <Box sx={{ minHeight: '70vh' }}>
                {draftTemplates.length === 0 ? (
                  <Typography variant="h6" fontStyle={'italic'}>
                    {' '}
                    No Archived Templates{' '}
                  </Typography>
                ) : (
                  archivedTemplates.map((template, _) => (
                    <Box key={template.id}>{template.name}</Box>
                  ))
                )}
              </Box>
            </Box>
          )}

          {status === enumStatus.Create && (
            <Box
              sx={{
                display: 'flex',
                flexDirection: 'column',
                borderRadius: 2,
                border: '1px solid',
                borderColor: colors.light.divider,
              }}
            >
              <Typography variant="h6" sx={{ fontWeight: '600' }}>
                {' '}
                Create Template:{' '}
              </Typography>
              {!creatingTemplate && (
                <Button
                  sx={{ color: 'black' }}
                  onClick={() => {
                    openCreate(true);
                  }}
                >
                  {' '}
                  Create{' '}
                </Button>
              )}
              {/* Code below is what actually shows up */}
              <Box sx={{ minHeight: '70vh' }}>
                {!creatingTemplate && (
                  <Typography variant="h6">
                    {' '}
                    Click the button to create a template!{' '}
                  </Typography>
                )}
                {creatingTemplate && (
                  <Box
                    sx={{
                      p: 2,
                      bgcolor: 'silver',
                      borderRadius: 2,
                      border: '1px solid',
                      borderColor: colors.light.divider,
                      minHeight: '65vh',
                    }}
                  >
                    <Typography
                      variant="h5"
                      sx={{ fontWeight: '600', paddingBottom: '1vh' }}
                    >
                      {' '}
                      {currentTemplate?.name}{' '}
                    </Typography>
                    <Box
                      sx={{
                        display: 'flex',
                        flexDirection: 'column',
                        borderRadius: 2,
                        border: '1px solid',
                        borderColor: 'white',
                        minHeight: '65vh',
                      }}
                    ></Box>
                  </Box>
                )}
              </Box>
              {/*Code below is the pop up for the above code*/}
              <Dialog open={createPopup} onClose={() => openCreate(false)}>
                <DialogTitle> Create New Template </DialogTitle>
                <DialogContent>
                  <TextField
                    label="Name"
                    fullWidth
                    value={templateName}
                    onChange={(e) => setTemplateName(e.target.value)}
                  />
                </DialogContent>
                <DialogActions>
                  <Button onClick={() => openCreate(false)}>Cancel</Button>
                  <Button
                    onClick={(e) => {
                      handleTemplateCreate(e);
                      create(true);
                    }}
                  >
                    {' '}
                    Submit
                  </Button>
                </DialogActions>
              </Dialog>
            </Box>
          )}
        </Box>
      </Box>
    </Container>
  );
}
